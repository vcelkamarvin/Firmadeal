"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function ArchiveConfirmation({ id, stamp, admin = false }: { id: string; stamp: string; admin?: boolean }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || done) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setMessage("");
    try {
      const rights = form.get("rights") === "on";
      const response = await fetch(admin ? "/api/admin/archivpruefung" : "/api/archivpruefung", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(admin
          ? { id, confirmedAt: stamp, rights, recipient: form.get("available") === "on" }
          : { id, version: stamp, rights, available: form.get("available") === "on" }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error ?? "Die Bestätigung konnte nicht gespeichert werden.");
      }
      setDone(true);
      setMessage(admin ? "Inserat freigegeben." : "Bestätigung eingegangen. Firmadeal prüft den Eintrag.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Bitte versuchen Sie es erneut.");
    } finally { setPending(false); }
  }

  return <form className="fd-form" onSubmit={submit}>
    <label><input type="checkbox" name="available" required disabled={done}/>{" "}
      {admin ? "Ich habe die aktuelle Verfügbarkeit und das Empfängerkonto geprüft." : "Der Betrieb steht mit diesen Angaben weiterhin zur Übergabe. Ich bin für Anfragen erreichbar."}</label>
    <label><input type="checkbox" name="rights" required disabled={done}/>{" "}
      {admin ? "Ich habe die Veröffentlichungsrechte und die sichtbaren Texte und Fotos geprüft." : "Ich darf den Betrieb mit diesem Text und diesen Fotos auf Firmadeal anbieten."}</label>
    <button className="fd-button" type="submit" disabled={pending || done}>
      {admin ? "Inserat reaktivieren" : "Verfügbarkeit bestätigen"}
    </button>
    {message && <small role="status">{message}</small>}
  </form>;
}
