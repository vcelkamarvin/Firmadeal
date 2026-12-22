"use client";
import { track } from "./analytics";
import { createContext, useContext, useState, useEffect } from "react";
export type Form = Record<string, string>;
const initial = {
  saved: [] as number[],
  compare: [] as number[],
  recent: [] as number[],
  searches: [] as string[],
  profile: {} as Form,
  draft: {} as Form,
  stages: {} as Form,
  messages: [] as { id: number; text: string }[],
  events: {} as Record<string, number>,
  docs: {} as Form,
  photos: [] as string[],
};
export type User = typeof initial;
export function useSession() {
  const [data, set] = useState(initial),
    [ready, readySet] = useState(false),
    [note, notify] = useState("");
  useEffect(() => {
    try {
      set({
        ...initial,
        ...JSON.parse(localStorage.getItem("dealovr-us-v1") || "{}"),
      });
    } catch {}
    readySet(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem("dealovr-us-v1", JSON.stringify(data));
      } catch {
        notify("Browser storage is full. Remove a photo to save changes.");
      }
  }, [data, ready]);
  useEffect(() => {
    if (note) {
      const t = setTimeout(() => notify(""), 3200);
      return () => clearTimeout(t);
    }
  }, [note]);
  function update(changes: Partial<User>) {
    set((old) => ({ ...old, ...changes }));
  }
  // A full page navigation cannot wait for the next React persistence effect.
  function saveBeforeNavigation(changes: Partial<User>) {
    const next = { ...data, ...changes };
    try {
      localStorage.setItem("dealovr-us-v1", JSON.stringify(next));
      set(next);
      return true;
    } catch {
      notify(
        "Couldn’t save your draft. Allow browser storage or free up space and try again.",
      );
      return false;
    }
  }
  function toggle(k: "saved" | "compare", id: number) {
    const list = data[k],
      has = list.includes(id);
    if (k === "compare" && !has && list.length >= 4)
      return notify("Remove a business before adding another. Limit 4.");
    if (!has) track(k === "saved" ? "listing_saved" : "comparison_started");
    update({ [k]: has ? list.filter((i) => i !== id) : [...list, id] });
    notify(
      has
        ? "Removed"
        : k === "saved"
          ? "Business saved"
          : "Added to comparison",
    );
  }
  return {
    data,
    ready,
    note,
    notify,
    update,
    toggle,
    set,
    saveBeforeNavigation,
  };
}
export const Session = createContext<ReturnType<typeof useSession>>(null!);
export const useUser = () => useContext(Session);
