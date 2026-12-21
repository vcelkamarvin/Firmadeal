import type { WizardData } from "@/lib/types";
import type { SellerPhoto } from "@/lib/seller-media";

export type LocalSellerDraft = {
  detail:WizardData;step:number;key:string;id:string|null;revision:string|null;
  successor:string;visibility:"private"|"public";photos:SellerPhoto[];
  photoChanges:boolean;analysisSections:string[];expires:number;paidEdit?:boolean;exampleId?:string;
};

export type SellerPrefill = {sector:string;region:string;successor?:string;exampleId?:string};

type StoredPhoto = SellerPhoto | { id:string; name:string; bytes:ArrayBuffer; mime:string };
type StoredDraft = Omit<LocalSellerDraft,"photos"> & { photos:StoredPhoto[] };

const databaseName = "firmadeal-seller-drafts";
const storeName = "drafts";
const photoBytes = new WeakMap<Blob,Promise<ArrayBuffer>>();
export const sellerDraftLifetime = 48*60*60*1000;

async function draftDatabase() {
  return new Promise<IDBDatabase>((resolve,reject) => {
    const request = indexedDB.open(databaseName,1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName,{keyPath:"key"});
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function readLocalDraft(key:string) {
  const db = await draftDatabase();
  return new Promise<LocalSellerDraft | null>((resolve,reject) => {
    const transaction = db.transaction(storeName,"readwrite");
    const found = transaction.objectStore(storeName).openCursor();
    let draft:StoredDraft | null = null;
    found.onsuccess = () => {
      const cursor = found.result;
      if (!cursor) return;
      const entry = cursor.value as StoredDraft;
      if (entry.expires <= Date.now()) cursor.delete();
      else if (entry.key === key) draft = entry;
      cursor.continue();
    };
    transaction.oncomplete = () => {
      db.close();
      resolve(draft ? {...draft,photos:draft.photos.map(photo => "bytes" in photo
        ? {id:photo.id,name:photo.name,file:new Blob([photo.bytes],{type:photo.mime})}
        : photo)} : null);
    };
    transaction.onabort = () => { db.close(); reject(transaction.error); };
  });
}

export async function writeLocalDraft(draft:LocalSellerDraft) {
  // Store bytes so browsers that cannot persist Blob objects still restore the complete photo draft.
  const photos = await Promise.all(draft.photos.map(async (photo): Promise<StoredPhoto> => {
    if (!("file" in photo)) return photo;
    const bytes = photoBytes.get(photo.file) ?? photo.file.arrayBuffer();
    photoBytes.set(photo.file,bytes);
    return {id:photo.id,name:photo.name,bytes:await bytes,mime:photo.file.type};
  }));
  const db = await draftDatabase();
  return new Promise<void>((resolve,reject) => {
    const transaction = db.transaction(storeName,"readwrite");
    transaction.objectStore(storeName).put({...draft,photos});
    transaction.oncomplete = () => { db.close(); resolve(); };
    transaction.onabort = () => { db.close(); reject(transaction.error); };
  });
}

export async function removeLocalDraft(key:string) {
  const db = await draftDatabase();
  return new Promise<void>((resolve,reject) => {
    const transaction = db.transaction(storeName,"readwrite");
    transaction.objectStore(storeName).delete(key);
    transaction.oncomplete = () => { db.close(); resolve(); };
    transaction.onabort = () => { db.close(); reject(transaction.error); };
  });
}
