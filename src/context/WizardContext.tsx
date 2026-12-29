"use client";

import { createContext,useContext,useEffect,useRef,useState,type ReactNode } from "react";
import { takeCategory } from "@/lib/sellerHandoff";
import { sectors } from "@/lib/firmadeal-taxonomy";
import { uuid } from "@/lib/firmadeal-input";
import type { SellerSession } from "@/lib/firmadeal-seller";
import type { WizardData } from "@/lib/types";
import { REGIONS_BY_COUNTRY } from "@/lib/types";
import { readLocalDraft,removeLocalDraft,sellerDraftLifetime,writeLocalDraft,type LocalSellerDraft,type SellerPrefill } from "@/lib/seller-local-draft";
import { sellerPhotoEntries } from "@/lib/seller-media";

const pointer = "firmadeal_sell_current";
const oldSession = "firmadeal_seller_v2";
const oldLocal = "firmadeal_wizard_draft";

const defaultData: WizardData = {
  type_of_operation: "",
  category: "",
  city: "",
  region: "",
  country: "DE",
  vat_number: "",
  company_name: "",
  founded_year: "",
  title: "",
  asking_price: "",
  asking_price_note: "",
  operating_summary: "",
  price_confidential: false,
  description: "",
  images: [],
  phone: "",
  contact_email: "",
  show_phone: false,
  reason_for_sale: "",
  status_business: "",
  business_model: "",
  business_model_chips: [],
  competition: "",
  competition_chips: [],
  assets_included: "",
  assets_checklist: [],
  reason_for_sale_notes: "",
  transferability_data: { independence: 5, customers: 5, stability: 5, costs: 5, processes: 5 },
  annual_revenue: "",
  ebitda: "",
  employees: "",
  employees_range: "",
  revenue_range: "",
  ebitda_range: "",
  plan: "",
};


function emptyDraft(initial?:SellerSession):LocalSellerDraft {
  return {key:initial?.paidEdit ? initial.id : initial?.draftKey ?? "",id:initial?.id ?? null,paidEdit:initial?.paidEdit,detail:{...defaultData,...initial?.data},
    step:1,revision:initial?.revision ?? null,successor:initial?.successor ?? "",visibility:initial?.visibility ?? "private",
    expires:0,photos:sellerPhotoEntries(initial?.photos ?? []),photoChanges:initial?.photosPending ?? false,
    analysisSections:initial?.analysisSections ?? []};
}

function useDraft(initial?:SellerSession,prefill?:SellerPrefill) {
  const [draft,setDraft] = useState(() => emptyDraft(initial));
  const [savedDraft,setSavedDraft] = useState<LocalSellerDraft|null>(null);
  const [ready,setReady] = useState(false);
  const [restoreError,setRestoreError] = useState("");
  const active = useRef(true);
  const restored = useRef(false);
  const finished = useRef(false);
  const saving = useRef<Promise<void>>(Promise.resolve());
  const exampleId = prefill?.exampleId;
  const draftPointer = exampleId ? `${pointer}:example:${exampleId}` : pointer;

  function update(updates:Partial<LocalSellerDraft>) {setDraft(current => ({...current,...updates}));}
  function updateData(updates:Partial<WizardData>) {setDraft(current => ({...current,detail:{...current.detail,...updates}}));}

  function persist(value=draft) {
    if (finished.current) return saving.current;
    const snapshot = {...value,expires:Date.now()+sellerDraftLifetime};
    const write = saving.current.catch(() => {}).then(async () => {
      await writeLocalDraft(snapshot);
      if (active.current) setSavedDraft(value);
      if (!snapshot.paidEdit) {
        try { sessionStorage.setItem(draftPointer,snapshot.key); localStorage.setItem(draftPointer,snapshot.key); } catch {}
      }
    });
    saving.current = write;
    return write;
  }

  useEffect(() => {
    active.current = true;
    if (!restored.current) {
      restored.current = true;
      void (async () => {
        const incoming = new URLSearchParams(location.search);
        const resume = incoming.get("wieder");
        let key = initial?.paidEdit ? initial.id : initial?.draftKey ?? (resume && uuid.test(resume) ? resume : "");
        let previous:LocalSellerDraft|null = null;
        let legacy;
        try {
          key ||= sessionStorage.getItem(draftPointer) || localStorage.getItem(draftPointer) || "";
          if (key && uuid.test(key)) previous = await readLocalDraft(key);
          if (!previous && !initial && !resume && !prefill) {
            const old = sessionStorage.getItem(oldSession) || localStorage.getItem(oldLocal);
            legacy = old ? JSON.parse(old) : null;
          }
        } catch {setRestoreError("Dieser Browser kann Entwürfe hier möglicherweise nur vorübergehend halten.");}
        if (previous && previous.exampleId === exampleId && (!prefill?.successor || previous.successor === prefill.successor) &&
          Boolean(previous.paidEdit) === Boolean(initial?.paidEdit) &&
          (!initial || (previous.id === initial.id && previous.revision === initial.revision))) {
          const requestedStep = initial && !resume ? incoming.get("schritt") : null;
          const detail = {...defaultData,...previous.detail};
          // Older profile links could leave an empty draft while the catalogue was hidden.
          if (prefill?.exampleId && !previous.id && previous.step===1 && !detail.category && !detail.region &&
              !detail.description && !detail.title && !detail.type_of_operation && detail.country==="DE") {
            detail.category = prefill.sector;
            detail.region = prefill.region;
          }
          setDraft({...previous,detail,
            step:requestedStep === "2" || requestedStep === "3" ? Number(requestedStep) : previous.step});
        } else {
          const first = {...emptyDraft(initial),exampleId};
          first.key ||= crypto.randomUUID();
          const requestedStep = initial ? incoming.get("schritt") : null;
          if (requestedStep === "2" || requestedStep === "3") first.step = Number(requestedStep);
          if (!initial) {
            const category = prefill?.sector || takeCategory() || incoming.get("sector") || "";
            const region = prefill?.region || incoming.get("region") || "";
            if (sectors.includes(category)) first.detail.category = category;
            if (REGIONS_BY_COUNTRY.DE.includes(region)) first.detail.region = region;
            first.successor = prefill?.successor ?? "";
          }
          if (legacy && typeof legacy.category === "string") {
            const {_step,_id,_key,_visibility,_successor,...detail} = legacy;
            first.detail = {...first.detail,...detail,images:[]};
            first.key = uuid.test(_key ?? "") ? _key : first.key;
            first.id = uuid.test(_id ?? "") ? _id : null;
            first.step = _step >= 4 ? 3 : _step === 3 ? 2 : 1;
            first.successor = uuid.test(_successor ?? "") ? _successor : first.successor;
            first.visibility = _visibility === "public" && !first.successor ? "public" : "private";
          }
          if (resume && !previous) setRestoreError("Dieser lokale Entwurf ist in diesem Browser nicht mehr verfügbar.");
          setDraft(first);
        }
        setReady(true);
      })();
    }
    return () => {active.current = false;};
  },[initial,prefill,draftPointer,exampleId]);

  useEffect(() => {
    if (!ready || !draft.key || finished.current || savedDraft === draft) return;
    let queued = false;
    function flush() {
      if (queued) return;
      queued = true;
      clearTimeout(timer);
      void persist(draft).catch(() => {
        if (active.current) setRestoreError("Lokales Speichern war nicht möglich. Lassen Sie dieses Fenster geöffnet.");
      });
    }
    const timer = setTimeout(flush,280);
    function saveOnHide() {
      if (document.visibilityState === "hidden") flush();
    }
    document.addEventListener("visibilitychange",saveOnHide);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange",saveOnHide);
    };
    // persist uses the snapshot and the write queue; changes are tracked on the full draft.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[draft,ready,savedDraft]);

  async function reset() {
    try { await saving.current; await removeLocalDraft(draft.key); } catch {}
    const next = {...emptyDraft(),key:crypto.randomUUID(),exampleId};
    if (prefill?.exampleId) {
      next.detail.category = prefill.sector;
      next.detail.region = prefill.region;
      const current = new URL(location.href);
      current.searchParams.delete("wieder");
      window.history.replaceState(window.history.state,"",current);
    } else {
      try { sessionStorage.removeItem(oldSession); localStorage.removeItem(oldLocal); } catch {}
      window.history.replaceState(null,"","/sell");
    }
    setDraft(next);
    setRestoreError("");
  }

  async function complete() {
    finished.current = true;
    try { await saving.current; await removeLocalDraft(draft.key); } catch {}
    try {
      for (const storage of [sessionStorage,localStorage]) if (storage.getItem(draftPointer) === draft.key) storage.removeItem(draftPointer);
      if (!draft.paidEdit && !exampleId) {sessionStorage.removeItem(oldSession);localStorage.removeItem(oldLocal);}
    } catch {}
  }

  return {draft,ready,saved:savedDraft===draft,restoreError,update,updateData,persist,reset,complete};
}

const WizardContext = createContext<ReturnType<typeof useDraft>|null>(null);

export function WizardProvider({children,initial,prefill}: {children:ReactNode;initial?:SellerSession;prefill?:SellerPrefill}) {
  return <WizardContext.Provider value={useDraft(initial,prefill)}>{children}</WizardContext.Provider>;
}

export function useWizard() {
  const context = useContext(WizardContext);
  if (!context) throw new Error("Seller draft provider is missing");
  return context;
}
