// Only the public criteria can cross the login boundary. Consent must be given after login.
const fields = ["role","sector","region","profession","years","months","budget_min","budget_max"] as const;
const sessionKey = "firmadeal-successor-draft-v1";
const prefix = sessionKey + ":resume:";
const lifetime = 24 * 60 * 60 * 1000;

type Criteria = Record<typeof fields[number],string>;
export function buyerDraft(values:Criteria, step:number) {
  return {
    step,
    values:Object.fromEntries(fields.map(key=>[key,values[key]])) as Criteria,
  };
}

type Draft = ReturnType<typeof buyerDraft>;

function parse(raw:string|null):Draft|null {
  try {
    const data = JSON.parse(raw ?? "null");
    if (![1,2,3].includes(data?.step) || !fields.every(k=>typeof data.values?.[k]==="string")) return null;
    return buyerDraft(data.values,data.step);
  } catch { return null; }
}

export function saveBuyerDraft(draft:Draft) {
  try { sessionStorage.setItem(sessionKey,JSON.stringify(draft)); } catch {}
}

export function clearBuyerDraft() {
  try { sessionStorage.removeItem(sessionKey); } catch {}
}

function expireTransfers() {
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(prefix)) continue;
    const created = Number(key.slice(prefix.length).split("-")[0]);
    if (!created || Date.now()-created >= lifetime) localStorage.removeItem(key);
  }
}

export function buyerLoginReturn(draft:Draft) {
  saveBuyerDraft(draft);
  try {
    expireTransfers();
    const id = Date.now() + "-" + crypto.randomUUID();
    localStorage.setItem(prefix+id,JSON.stringify(draft));
    return "/kaeufer?entwurf="+id;
  } catch { return "/kaeufer"; }
}

export function restoreBuyerDraft(id:string|null) {
  try {
    expireTransfers();
    if (id && /^\d{13}-[a-f0-9-]{36}$/.test(id)) {
      const draft = parse(localStorage.getItem(prefix+id));
      if (draft) {
        saveBuyerDraft(draft);
        localStorage.removeItem(prefix+id);
        return draft;
      }
    }
  } catch {}
  try { return parse(sessionStorage.getItem(sessionKey)); } catch { return null; }
}
