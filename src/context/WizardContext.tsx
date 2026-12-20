"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { takeCategory } from "@/lib/sellerHandoff";
import { sectors } from "@/lib/firmadeal-taxonomy";
import type { SellerSession } from "@/lib/firmadeal-seller";
import { WizardData } from "@/lib/types";

const DRAFT_KEY = "firmadeal_wizard_draft";
const SESSION_KEY = "firmadeal_seller_v2";

interface WizardContextType {
  draftKey: string;
  visibility: "private" | "public";
  setVisibility: (v: "private" | "public") => void;
  successor: string;
  step: number;
  setStep: (step: number) => void;
  data: WizardData;
  updateData: (updates: Partial<WizardData>) => void;
  listingId: string | null;
  setListingId: (id: string) => void;
  resetWizard: () => void;
}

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
  price_confidential: false,
  description: "",
  images: [],
  phone: "",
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

const WizardContext = createContext<WizardContextType>({
  draftKey: "", visibility: "private", setVisibility: () => {}, successor: "",
  step: 1,
  setStep: () => {},
  data: defaultData,
  updateData: () => {},
  listingId: null,
  setListingId: () => {},
  resetWizard: () => {},
});

export function WizardProvider({children,initial}: {children:React.ReactNode;initial?:SellerSession}) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<WizardData>({...defaultData,...initial?.data});
  const [listingId, setListingId] = useState<string | null>(initial?.id ?? null);

  const [draftKey, setDraftKey] = useState("");
  const [visibility, setVisibility] = useState<"private" | "public">(initial?.visibility ?? "private");
  const [successor, setSuccessor] = useState(initial?.successor ?? "");
  const [restored, setRestored] = useState(false);
  const initialized = React.useRef(false);

  // Restore draft from localStorage on mount (client-only via useEffect)
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    setRestored(true);
    const incoming = new URLSearchParams(location.search);
    setDraftKey(initial?.draftKey || crypto.randomUUID());
    if (initial) return;
    if (incoming.get("neu") === "1") {
      setSuccessor(incoming.get("nachfolger") ?? "");
      const newRegion = incoming.get("region");
      const newSector = incoming.get("sector");
      setData({...defaultData,region:newRegion ?? "",category:newSector && sectors.includes(newSector) ? newSector : ""});
      window.history.replaceState(null,"",incoming.get("nachfolger") ? `/sell?nachfolger=${encodeURIComponent(incoming.get("nachfolger")!)}` : "/sell");
      return;
    }
    const candidate = incoming.get("sector");
    const category = takeCategory() || (candidate && sectors.includes(candidate) ? candidate : null);
    try {
      const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(DRAFT_KEY);
      setSuccessor(incoming.get("nachfolger") ?? "");
      const region = incoming.get("region");
      if (region) setData((prev) => ({...prev,region}));
      if (raw) {
        const parsed = JSON.parse(raw);
        const { _step, _id, _key, _successor, _visibility, ...dataFields } = parsed;
        if (_key) setDraftKey(_key);
        if (_id) setListingId(_id);
        if (_visibility === "public" && !incoming.get("nachfolger")) setVisibility("public");
        if (!incoming.get("nachfolger") && _successor) setSuccessor(_successor);
        // Only prefill an untouched draft, never overwrite a previous listing.
        if (category && _step === 1 && JSON.stringify({ ...defaultData, ...dataFields }) === JSON.stringify(defaultData)) {
          dataFields.category = category;
        }
        setData((prev) => ({
          ...prev,
          ...dataFields,
          images: [], // File objects can't be serialised — always start empty
          transferability_data: {
            ...prev.transferability_data,
            ...(dataFields.transferability_data ?? {}),
          },
        }));
        // Restore the wizard step (1–4) so a page refresh returns user to where they were
        if (typeof _step === "number" && _step >= 1 && _step <= 5) {
          setStep(_step);
        }
      } else if (category) {
        setData((previous) => ({...previous,category}));
      }
    } catch {
      // Corrupt draft — ignore and start fresh
    }
  }, [initial]);

  // Auto-save draft (data + step) whenever either changes
  useEffect(() => {
    try {
      if (!restored) return;
      const { images, ...rest } = data;
      void images;
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...rest, _step: step, _key: draftKey,
        _id: listingId, _successor: successor, _visibility: visibility }));
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // localStorage unavailable (private mode, quota exceeded) — ignore
    }
  }, [data, step, restored, draftKey, listingId, successor, visibility]);

  const updateData = (updates: Partial<WizardData>) => {
    setData((prev) => ({ ...prev, ...updates }));
  };

  const resetWizard = () => {
    try { localStorage.removeItem(DRAFT_KEY); sessionStorage.removeItem(SESSION_KEY); } catch {}
    setData(defaultData);
    setStep(1);
    setListingId(null);
    setDraftKey(crypto.randomUUID());
    setVisibility("private");
    setSuccessor("");
  };

  return (
    <WizardContext.Provider
      value={{ draftKey, visibility, setVisibility, successor, step, setStep, data, updateData, listingId, setListingId, resetWizard }}
    >
      {children}
    </WizardContext.Provider>
  );
}

export function useWizard() {
  return useContext(WizardContext);
}
