"use client";
import { useEffect, useRef, useState } from "react";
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
import { questions } from "./questions";
import { track } from "./analytics";

type Room = {
  market?: boolean;
  id: string;
  title: string;
  summary: string;
  price: number;
  owner: boolean;
  emailEnabled?: boolean;
  views?: number;
  firstOfferHours?: number;
  expires: number;
  threads: Record<
    string,
    {
      seller: boolean;
      time: number;
      text: string;
      email?: string;
      offer?: number;
    }[]
  >;
};
class RoomUnavailable extends Error {}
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
  if (response.status === 404) throw new RoomUnavailable(result.error);
  if (!response.ok) throw Error(result.error || "Please try again.");
  return result;
}
function remember(r: Room) {
  const rooms = readRooms().filter((x) => x.id !== r.id);
  rooms.unshift({
    id: r.id,
    title: r.title,
    owner: r.owner,
    market: r.market,
    expires: r.expires,
  });
  try {
    localStorage.setItem("dealovr-links", JSON.stringify(rooms.slice(0, 60)));
  } catch {}
}
function readRooms(): Pick<
  Room,
  "id" | "title" | "owner" | "expires" | "market"
>[] {
  try {
    return JSON.parse(localStorage.getItem("dealovr-links") || "[]").filter(
      (r: Room) => r.expires > Date.now() && /^[a-f0-9]{64}$/.test(r.id),
    );
  } catch {
    return [];
  }
}
function elapsed(hours?: number) {
  if (hours == null) return undefined;
  if (hours === 0) return "Under 1 hour";
  return hours < 24
    ? hours + " hr"
    : Math.floor(hours / 24) + (hours < 48 ? " day" : " days");
}
export function usePreviewActivity() {
  const [count, set] = useState<{
    views: number;
    firstOffer?: string;
    market?: boolean;
  }>();
  useEffect(() => {
    let current = true;
    const room = readRooms()
      .filter((r) => r.owner)
      .sort((a, b) => b.expires - a.expires)[0];
    if (room)
      call("view", { id: room.id, market: room.market })
        .then((r) => {
          if (current && r.owner)
            set({
              market: room.market,
              views: r.views || 0,
              firstOffer: elapsed(r.firstOfferHours),
            });
        })
        .catch(() => {});
    return () => {
      current = false;
    };
  }, []);
  return count;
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
  const [sellerEmail, setSellerEmail] = useState("");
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
          {room.emailEnabled && (
            <small>Email alerts are on for this preview.</small>
          )}
          <a className="link line" href={address(room.id)}>
            Read replies or stop sharing <ArrowRight size={16} />
          </a>
        </>
      ) : (
        <>
          <label>
            Email for buyer messages and offers (optional)
            <input
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              maxLength={254}
              value={sellerEmail}
              onChange={(e) => setSellerEmail(e.target.value)}
            />
          </label>
          <button
            className="primary"
            disabled={busy}
            onClick={async () => {
              wait(true);
              fail("");
              try {
                const r = await call("create", {
                  sellerEmail: sellerEmail.trim(),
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
            {busy ? "Creating…" : "Create preview link"}{" "}
            <ArrowRight size={16} />
          </button>
        </>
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
      <h2>Conversations</h2>
      {rooms.map((r) => (
        <a
          key={r.id}
          className="between"
          href={r.market ? "/listing/" + r.id + "#messages" : address(r.id)}
        >
          <div>
            <b>{r.title}</b>
            <small>
              {r.owner ? "Your listing" : "Buyer conversation"} ·{" "}
              {r.market
                ? "Seller listing"
                : "Expires " + new Date(r.expires).toLocaleDateString("en-US")}
            </small>
          </div>
          <ArrowRight size={18} />
        </a>
      ))}
    </section>
  );
}
export function SharedPreview({ listingId }: { listingId?: string } = {}) {
  const Wrapper = listingId ? "aside" : "main";
  const [room, set] = useState<Room>(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [active, pick] = useState(""),
    [drafts, write] = useState<Form>({}),
    [closed, close] = useState(false);
  const [email, setEmail] = useState(""),
    [offer, setOffer] = useState(""),
    [terms, setTerms] = useState(""),
    [sent, markSent] = useState("");
  const [refreshed, stamp] = useState("");
  const [retry, retryLoad] = useState(0);
  useEffect(() => {
    let current = true;
    fail("");
    function load() {
      const id = listingId || location.hash.slice(1);
      call("view", { id, market: !!listingId })
        .then((r) => {
          if (current) {
            if (r.owner || r.threads.mine.length)
              remember({ ...r, market: !!listingId });
            if (r.owner && listingId) {
              const index =
                Number(
                  new URLSearchParams(location.search).get("conversation"),
                ) - 1;
              const selected = Object.keys(r.threads)[index];
              if (selected) pick(selected);
            }
            if (!r.owner) {
              const last = r.threads.mine
                .slice()
                .reverse()
                .find((m) => !m.seller);
              setEmail(last?.email || "");
            }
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
    if (!listingId) window.addEventListener("hashchange", reload);
    return () => {
      current = false;
      window.removeEventListener("hashchange", reload);
    };
  }, [listingId, retry]);
  const poll =
    room && !busy && !closed && (room.owner || room.threads.mine.length)
      ? room.id
      : "";
  const isOwner = room?.owner;
  useEffect(() => {
    if (!poll) return;
    let current = true,
      pending = false;
    async function refresh() {
      if (document.hidden || pending) return;
      pending = true;
      try {
        const r = await call("view", { id: poll, market: !!listingId });
        if (!current) return;
        if (r.owner !== isOwner) {
          location.reload();
          return;
        }
        set(r);
        stamp(new Date().toLocaleTimeString("en-US"));
      } catch (e) {
        if (current) {
          stamp("");
          if (e instanceof RoomUnavailable) {
            fail(e.message);
            set(undefined);
          }
        }
      } finally {
        pending = false;
      }
    }
    const timer = window.setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      current = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [poll, listingId, isOwner]);
  const threads = Object.keys(room?.threads || {});
  const thread = active || threads[0],
    text = drafts[thread] || "";
  const hasOffer = !!offer && !room?.owner;
  const message = [
    text.trim() || (hasOffer ? "I’d like to make a non-binding offer." : ""),
    hasOffer && terms.trim() ? "Terms · " + terms.trim() : "",
  ]
    .filter(Boolean)
    .join("\n");
  const transcript = useRef<HTMLDivElement>(null);
  const messageCount = room?.threads[thread]?.length;
  useEffect(() => {
    const node = transcript.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [thread, messageCount]);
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
        market: !!listingId,
        ...(action === "send"
          ? {
              text: message,
              thread,
              ...(!room.owner
                ? {
                    email: email.trim(),
                    offer: offer ? Number(offer) : undefined,
                  }
                : {}),
            }
          : {}),
      });
      if (action === "revoke") {
        close(true);
        localStorage.setItem(
          "dealovr-links",
          JSON.stringify(readRooms().filter((x) => x.id !== room.id)),
        );
      } else {
        set(r);
        remember({ ...r, market: !!listingId });
        if (action === "send") {
          write((prev) => ({ ...prev, [thread]: "" }));
          markSent(
            room.owner
              ? "Reply sent"
              : hasOffer
                ? "Offer sent"
                : "Message sent",
          );
          setOffer("");
          setTerms("");
          track("shared_message_sent");
        } else stamp(new Date().toLocaleTimeString("en-US"));
      }
    } catch (e) {
      if (e instanceof RoomUnavailable) set(undefined);
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <Wrapper
      id={listingId ? "messages" : undefined}
      className={
        listingId ? "sharedRoom liveInbox" : "wrap page narrow sharedRoom"
      }
    >
      {!listingId && (
        <a href="/dashboard/messages" className="link">
          ← Messages
        </a>
      )}
      {closed ? (
        <h1>Preview deleted</h1>
      ) : !room ? (
        <>
          <p role="status">
            {error || (listingId ? "Opening messages…" : "Opening preview…")}
          </p>
          {error && (
            <button className="link" onClick={() => retryLoad((x) => x + 1)}>
              Try again
            </button>
          )}
        </>
      ) : (
        <>
          <section>
            {!listingId && (
              <>
                <b className="green line">
                  <LockKeyhole size={15} />
                  Shared preview · Unverified
                </b>
                <h1>{room.title}</h1>
                <strong>{usd(room.price)}</strong>
                <p>{room.summary}</p>
                <small>
                  Link expires{" "}
                  {new Date(room.expires).toLocaleDateString("en-US")}. Anyone
                  with the link can see this preview.
                </small>
              </>
            )}
            {room.owner && (
              <>
                {!listingId && <CopyLink id={room.id} />}
                <div className="previewStats">
                  {room.views || 0} unique{" "}
                  {room.views === 1 ? "browser" : "browsers"} · {threads.length}{" "}
                  {threads.length === 1 ? "conversation" : "conversations"}
                  {room.firstOfferHours != null &&
                    " · First offer in " +
                      elapsed(room.firstOfferHours)?.toLowerCase()}
                </div>
              </>
            )}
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
          {listingId && !room.owner && (
            <p className="listingContext">
              {room.title} · {usd(room.price)}
            </p>
          )}
          {refreshed && <small role="status">Last checked {refreshed}</small>}
          {room.owner && !threads.length ? (
            <p>No questions yet. Share this page with a buyer.</p>
          ) : (
            <>
              {room.owner && (
                <div className="actions">
                  {threads.map((t, i) => (
                    <button
                      key={t}
                      className={thread === t ? "primary" : "secondary"}
                      disabled={busy}
                      onClick={() => {
                        pick(t);
                        markSent("");
                      }}
                    >
                      Buyer {i + 1} ({room.threads[t].length})
                      {thread !== t &&
                        room.threads[t].at(-1)?.seller === false &&
                        " · Awaiting reply"}
                    </button>
                  ))}
                </div>
              )}
              <div ref={transcript} className="transcript" aria-live="polite">
                {room.threads[thread]?.map((m, i) => (
                  <div
                    key={i}
                    className={m.seller === room.owner ? "mine" : ""}
                  >
                    <small>
                      {m.seller ? "Seller" : "Buyer"} ·{" "}
                      {new Date(m.time).toLocaleString("en-US")}
                    </small>
                    {m.email && <b className="replyEmail">{m.email}</b>}
                    {m.offer && (
                      <b className="replyEmail">
                        Indicative offer · {usd(m.offer)}
                      </b>
                    )}
                    {m.text}
                  </div>
                ))}
              </div>
              <form
                className="inquiryComposer"
                onChange={() => markSent("")}
                onSubmit={(e) => {
                  e.preventDefault();
                  change("send");
                }}
              >
                {!room.owner && (
                  <div className="fields">
                    <label>
                      Reply email {!listingId && "(optional)"}
                      <input
                        disabled={busy}
                        type="email"
                        required={!!listingId}
                        placeholder="you@example.com"
                        autoComplete="email"
                        maxLength={254}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </label>
                  </div>
                )}
                <label>
                  {room.owner ? "Reply to buyer" : "Your question"}
                  <textarea
                    disabled={busy}
                    maxLength={1200}
                    required={!hasOffer}
                    placeholder={
                      hasOffer
                        ? "Add a note to your offer (optional)"
                        : "Write a message…"
                    }
                    value={text}
                    onChange={(e) =>
                      write({ ...drafts, [thread]: e.target.value })
                    }
                  />
                </label>
                {!room.owner && (
                  <>
                    <div
                      className="askQuick"
                      role="group"
                      aria-label="Add a question"
                    >
                      {[
                        "Financials",
                        "Financing",
                        "Owner’s role",
                        "Handover",
                        "What’s included?",
                      ].map((item, i) => {
                        const q = questions[i],
                          selected = text.includes(q);
                        const next = selected
                          ? text.replace(q, "").trim()
                          : [text.trim(), q].filter(Boolean).join("\n");
                        return (
                          <button
                            type="button"
                            disabled={busy || next.length > 1200}
                            key={item}
                            aria-pressed={selected}
                            onClick={() => {
                              markSent("");
                              write({ ...drafts, [thread]: next });
                            }}
                          >
                            {item}
                          </button>
                        );
                      })}
                    </div>
                    <label>
                      Offer in USD <span className="optional">(optional)</span>
                      <input
                        disabled={busy}
                        type="number"
                        min={1}
                        max={99999999999}
                        inputMode="numeric"
                        placeholder={"Asking " + usd(room.price)}
                        value={offer}
                        onPaste={(e) => {
                          const amount = e.clipboardData
                            .getData("text")
                            .trim()
                            .replace(/^\$/, "")
                            .replace(/,/g, "");
                          if (/^\d{1,11}$/.test(amount)) {
                            e.preventDefault();
                            setOffer(amount);
                            markSent("");
                          }
                        }}
                        onChange={(e) => setOffer(e.target.value)}
                      />
                    </label>
                    {hasOffer && (
                      <label>
                        Offer details{" "}
                        <span className="optional">(optional)</span>
                        <textarea
                          disabled={busy}
                          maxLength={500}
                          placeholder="Financing, timing or conditions"
                          value={terms}
                          onChange={(e) => setTerms(e.target.value)}
                        />
                      </label>
                    )}
                  </>
                )}
                {message.length > 1200 && (
                  <p role="alert">
                    Shorten the message and terms by {message.length - 1200}{" "}
                    characters.
                  </p>
                )}
                <small>
                  {room.owner
                    ? room.emailEnabled
                      ? "We’ll email you about new messages and offers."
                      : "Check replies here in this browser."
                    : room.emailEnabled
                      ? "The seller sees your email and any non-binding offer. We’ll use your email for reply alerts."
                      : "The seller sees any email and offer you include. Offers are non-binding."}
                </small>
                <button
                  className="primary"
                  disabled={busy || !message || message.length > 1200}
                >
                  <Send size={16} />{" "}
                  {busy ? "Sending…" : hasOffer ? "Send offer" : "Send message"}
                </button>
                {sent && (
                  <strong className="sentConfirmation" role="status">
                    {sent}
                  </strong>
                )}
              </form>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          {room.owner && !listingId && (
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
    </Wrapper>
  );
}
