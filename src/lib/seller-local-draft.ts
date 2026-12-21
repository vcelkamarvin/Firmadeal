import type { WizardData } from "@/lib/types";
import type { SellerPhoto } from "@/lib/seller-media";

export type LocalSellerDraft = {
  detail:WizardData;step:number;key:string;id:string|null;revision:string|null;
  successor:string;visibility:"private"|"public";photos:SellerPhoto[];
  photoChanges:boolean;analysisSections:string[];expires:number;paidEdit?:boolean;
};

const databaseName = "firmadeal-seller-drafts";
const storeName = "drafts";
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
    let draft:LocalSellerDraft | null = null;
    found.onsuccess = () => {
      const cursor = found.result;
      if (!cursor) return;
      const entry = cursor.value as LocalSellerDraft;
      if (entry.expires <= Date.now()) cursor.delete();
      else if (entry.key === key) draft = entry;
      cursor.continue();
    };
    transaction.oncomplete = () => { db.close(); resolve(draft); };
    transaction.onabort = () => { db.close(); reject(transaction.error); };
  });
}

export async function writeLocalDraft(draft:LocalSellerDraft) {
  const db = await draftDatabase();
  return new Promise<void>((resolve,reject) => {
    const transaction = db.transaction(storeName,"readwrite");
    transaction.objectStore(storeName).put(draft);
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
