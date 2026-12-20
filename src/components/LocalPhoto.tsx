"use client";
import { useEffect, useRef, useState } from "react";
import { dimensions, envelope, maxBytes } from "@/lib/photoEnvelope";
export type Photo = { file: File; bitmap: ImageBitmap };
export default function LocalPhoto({
  value,
  change,
  draft,
}: {
  value?: Photo;
  change?: (p?: Photo) => void;
  draft?: { id: string; revision: string };
}) {
  const [message, setMessage] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const generation = useRef(0);
  useEffect(
    () => () => {
      generation.current++;
    },
    [],
  );
  useEffect(() => {
    const el = canvas.current;
    if (el && value) {
      const { bitmap } = value;
      el.width = Math.min(bitmap.width, 640);
      el.height = Math.round((el.width * bitmap.height) / bitmap.width);
      el.getContext("2d")?.drawImage(bitmap, 0, 0, el.width, el.height);
    }
  }, [value]);
  async function choose(file: File) {
    const seq = ++generation.current;
    setMessage("Bild wird geprüft …");
    let bitmap: ImageBitmap | undefined;
    try {
      if (file.size > maxBytes) throw Error();
      envelope(new Uint8Array(await file.arrayBuffer()), file.type);
      bitmap = await createImageBitmap(file);
      dimensions(bitmap.width, bitmap.height);
      if (seq !== generation.current) {
        bitmap.close();
        return;
      }
      change?.({ file, bitmap });
      setMessage("");
    } catch {
      bitmap?.close();
      if (seq === generation.current)
        setMessage(
          "Bild abgelehnt. Bitte Format, Größe und Maße prüfen. Sie können ohne Foto fortfahren.",
        );
    }
  }
  async function check(file: File) {
    const seq = ++generation.current;
    if (!draft) return;
    setMessage("Lokale Prüfung läuft …");
    try {
      const r = await fetch("/api/seller/photo", {
        method: "POST",
        headers: {
          "Content-Type": file.type,
          "X-Draft": draft.id,
          "X-Revision": draft.revision,
        },
        body: file,
        cache: "no-store",
      });
      if (seq === generation.current)
        setMessage(
          r.ok
            ? "Geprüft und verworfen. Das Bild bleibt nur in diesem Tab."
            : r.status === 409
              ? "Entwurf nicht mehr aktuell. Bitte neu laden."
              : "Fototest fehlgeschlagen. Das Bild wurde nicht gespeichert.",
        );
    } catch {
      if (seq === generation.current)
        setMessage("Prüfung nicht erreichbar. Das Bild bleibt lokal.");
    }
  }
  return (
    <aside className="text-sm space-y-2 rounded-xl border p-3">
      <strong>Foto ausprobieren · optional</strong>
      <p>
        Nur in diesem Tab. Kein Teil des gespeicherten oder veröffentlichten
        Inserats. Verwenden Sie nur eigene Bilder ohne Personen, Logos,
        Schilder, Adressen oder Dokumente. Auch Details im Hintergrund können
        Sie erkennbar machen.
      </p>
      {change && (
        <label className="block">
          JPEG, PNG oder WebP · Standbild bis 3 MiB · 64–4096 px je Seite, max.
          12 MP
          <input
            className="block w-full py-2 file:rounded-lg file:p-2 file:bg-green-50"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void choose(file);
            }}
          />
        </label>
      )}
      {value && (
        <>
          <canvas
            ref={canvas}
            className="max-h-48 max-w-full object-contain"
            aria-label="Lokale Fotovorschau"
            role="img"
          />
          {change && (
            <button
              className="underline p-2"
              type="button"
              onClick={() => {
                generation.current++;
                change();
                setMessage("");
              }}
            >
              Foto entfernen
            </button>
          )}
          {draft && (
            <>
              <p>
                Nur auf Wunsch prüft der lokale Testserver das Original,
                entfernt Metadaten und verwirft beide Dateien.
              </p>
              <button
                type="button"
                className="underline p-2"
                onClick={() => void check(value.file)}
              >
                Bild lokal prüfen lassen
              </button>
            </>
          )}
        </>
      )}
      <p role="status">{message}</p>
    </aside>
  );
}
