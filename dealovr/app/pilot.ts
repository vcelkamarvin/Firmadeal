import { validPilot, type Pilot } from "../core/attribution";
const key = "dealovr-us-consented-pilot-v1";

export function rememberedPilot() {
  try {
    if (
      navigator.doNotTrack === "1" ||
      ("globalPrivacyControl" in navigator && navigator.globalPrivacyControl)
    ) {
      localStorage.removeItem(key);
      return;
    }
    const saved = localStorage.getItem(key);
    if (!saved) return;
    const touch = validPilot(JSON.parse(saved));
    if (!touch) localStorage.removeItem(key);
    return touch;
  } catch {
    return;
  }
}

export function setPilot(value: Pilot | undefined) {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function draftPilot(draft: Record<string, string>) {
  const touch = rememberedPilot();
  return touch && touch.pilot_first_seen === draft.pilot_first_seen
    ? touch
    : undefined;
}
