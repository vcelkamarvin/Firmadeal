"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Copy,
  RefreshCw,
  Send,
  Link2,
  LockKeyhole,
} from "lucide-react";
import { usd } from "../core/data";
import { type Form } from "./state";
import { track } from "./analytics";

type Room = {
  id: string;
  title: string;
  summary: string;
  price: number;
  owner: boolean;
  expires: number;
  threads: Record<string, { seller: boolean; time: number; text: string }[]>;
};
async function call(
  action: string,
  input: Record<string, unknown>,
): Promise<Room> {
  const response = await fetch("/api/inquiries", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...input }),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error || "Please try again.");
  return result;
}
function remember(r: Room) {
  const rooms = readRooms().filter((x) => x.id !== r.id);
  rooms.unshift({
    id: r.id,
    title: r.title,
    owner: r.owner,
    expires: r.expires,
  });
  try {
    localStorage.setItem("dealovr-links", JSON.stringify(rooms.slice(0, 60)));
  } catch {}
}
function readRooms(): Pick<Room, "id" | "title" | "owner" | "expires">[] {
  try {
    return JSON.parse(localStorage.getItem("dealovr-links") || "[]").filter(
      (r: Room) => r.expires > Date.now() && /^[a-f0-9]{64}$/.test(r.id),
    );
  } catch {
    return [];
  }
}
function address(id: string) {
  return location.origin + "/preview#" + id;
}
function CopyLink({ id }: { id: string }) {
  const [copied, mark] = useState(false);
  return (
    <div className="copyBox">
      <input
        readOnly
        aria-label="Preview link"
        value={address(id)}
        onFocus={(e) => e.target.select()}
      />
      <button
        className="secondary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(address(id));
            mark(true);
          } catch {
            prompt("Copy link", address(id));
          }
        }}
      >
        <Copy size={16} />
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}
export function ShareDraft({ draft }: { draft: Form }) {
  const [room, set] = useState<Room>(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  return (
    <section className="shareDraft box">
      <b className="green line">
        <Link2 size={17} /> Private preview · Optional
      </b>
      <h2>Hear from a buyer</h2>
      <p>
        Anyone with the link can see these three details for 7 days and message
        you. Use sample details only.
      </p>
      <div className="snapshot">
        <b>{draft.title}</b>
        <strong>{usd(+draft.price)}</strong>
        <span>{draft.summary}</span>
      </div>
      {room ? (
        <>
          <CopyLink id={room.id} />
          <a className="link line" href={address(room.id)}>
            Read replies or stop sharing <ArrowRight size={16} />
          </a>
        </>
      ) : (
        <button
          className="primary"
          disabled={busy}
          onClick={async () => {
            wait(true);
            fail("");
            try {
              const r = await call("create", {
                title: draft.title,
                price: +draft.price,
                summary: draft.summary,
              });
              remember(r);
              set(r);
              track("preview_link_created");
            } catch (e) {
              fail((e as Error).message);
            } finally {
              wait(false);
            }
          }}
        >
          {busy ? "Creating…" : "Create preview link"} <ArrowRight size={16} />
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      <small>
        Shared online. Return to{" "}
        <a className="link" href="/dashboard/messages">
          Messages
        </a>{" "}
        in this browser to reply. Keep your cookies.
      </small>
    </section>
  );
}
export function SharedLinks() {
  const [rooms, set] = useState<ReturnType<typeof readRooms>>([]);
  useEffect(() => set(readRooms()), []);
  if (!rooms.length) return null;
  return (
    <section className="sharedLinks">
      <h2>Shared previews</h2>
      {rooms.map((r) => (
        <a key={r.id} className="between" href={address(r.id)}>
          <div>
            <b>{r.title}</b>
            <small>
              {r.owner ? "Your listing" : "Buyer conversation"} · Expires{" "}
              {new Date(r.expires).toLocaleDateString("en-US")}
            </small>
          </div>
          <ArrowRight size={18} />
        </a>
      ))}
    </section>
  );
}
export function SharedPreview() {
  const [room, set] = useState<Room>(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [active, pick] = useState(""),
    [drafts, write] = useState<Form>({}),
    [closed, close] = useState(false);
  const [refreshed, stamp] = useState("");
  useEffect(() => {
    let current = true;
    function load() {
      const id = location.hash.slice(1);
      call("view", { id })
        .then((r) => {
          if (current) {
            if (r.owner || r.threads.mine.length) remember(r);
            set(r);
          }
        })
        .catch((e) => {
          if (current) fail(e.message);
        });
    }
    load();
    function reload() {
      location.reload();
    }
    window.addEventListener("hashchange", reload);
    return () => {
      current = false;
      window.removeEventListener("hashchange", reload);
    };
  }, []);
  const threads = Object.keys(room?.threads || {});
  const thread = active || threads[0],
    text = drafts[thread] || "";
  async function change(action: string) {
    if (!room || busy) return;
    if (
      action === "revoke" &&
      !confirm("Delete this link and all its messages?")
    )
      return;
    fail("");
    wait(true);
    try {
      const r = await call(action, {
        id: room.id,
        ...(action === "send" ? { text, thread } : {}),
      });
      if (action === "revoke") {
        close(true);
        localStorage.setItem(
          "dealovr-links",
          JSON.stringify(readRooms().filter((x) => x.id !== room.id)),
        );
      } else {
        set(r);
        remember(r);
        if (action === "send") {
          write({ ...drafts, [thread]: "" });
          track("shared_message_sent");
        } else stamp(new Date().toLocaleTimeString("en-US"));
      }
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <main className="wrap page narrow sharedRoom">
      <a href="/dashboard/messages" className="link">
        ← Messages
      </a>
      {closed ? (
        <h1>Preview deleted</h1>
      ) : !room ? (
        <p role="status">{error || "Opening preview…"}</p>
      ) : (
        <>
          <section>
            <b className="green line">
              <LockKeyhole size={15} />
              Shared preview · Unverified
            </b>
            <h1>{room.title}</h1>
            <strong>{usd(room.price)}</strong>
            <p>{room.summary}</p>
            <small>
              Link expires {new Date(room.expires).toLocaleDateString("en-US")}.
              Anyone with the link can see this preview.
            </small>
            {room.owner && <CopyLink id={room.id} />}
          </section>
          <div className="between">
            <h2>{room.owner ? "Buyer messages" : "Message the seller"}</h2>
            <button
              className="link"
              disabled={busy}
              onClick={() => change("view")}
            >
              <RefreshCw size={15} /> Refresh
            </button>
          </div>
          {refreshed && <small role="status">Last checked {refreshed}</small>}
          {room.owner && !threads.length ? (
            <p>No questions yet. Send your preview link to a buyer to start.</p>
          ) : (
            <>
              {room.owner && (
                <div className="actions">
                  {threads.map((t, i) => (
                    <button
                      key={t}
                      className={thread === t ? "primary" : "secondary"}
                      onClick={() => pick(t)}
                    >
                      Buyer {i + 1} ({room.threads[t].length})
                    </button>
                  ))}
                </div>
              )}
              <div className="transcript" aria-live="polite">
                {room.threads[thread]?.map((m, i) => (
                  <div
                    key={i}
                    className={m.seller === room.owner ? "mine" : ""}
                  >
                    <small>
                      {m.seller ? "Seller" : "Buyer"} ·{" "}
                      {new Date(m.time).toLocaleString("en-US")}
                    </small>
                    {m.text}
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  change("send");
                }}
              >
                <label>
                  {room.owner ? "Reply to buyer" : "Your question"}
                  <textarea
                    maxLength={1200}
                    required
                    placeholder="Write a message…"
                    value={text}
                    onChange={(e) =>
                      write({ ...drafts, [thread]: e.target.value })
                    }
                  />
                </label>
                <small>
                  Sent online. Keep sensitive details out. Check replies in this
                  browser using Refresh.
                </small>
                <button className="primary" disabled={busy || !text.trim()}>
                  Send message <Send size={16} />
                </button>
              </form>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          {room.owner && (
            <button
              className="link stopLink"
              disabled={busy}
              onClick={() => change("revoke")}
            >
              Stop sharing and delete messages
            </button>
          )}
        </>
      )}
    </main>
  );
}
