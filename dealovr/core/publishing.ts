import { randomBytes } from "node:crypto";
import { get, list, put } from "@vercel/blob";
import sharp from "sharp";
import type { NextRequest } from "next/server.js";
import type { Config, State } from "./billing.ts";
import { createHash } from "node:crypto";

type Details = Partial<
  Record<
    | "description"
    | "model"
    | "financials"
    | "highlights"
    | "growth"
    | "training",
    string
  >
>;
export type Listing = {
  id: string;
  title: string;
  summary: string;
  price: number;
  industry: string;
  state: string;
  details: Details;
  photos: string[];
  publishedAt: number;
};
export type Card = Listing & { tier: number };
export type Publication = {
  visibility: "published" | "paused" | "sold";
  content: Listing;
};
const idPattern = /^[a-f0-9]{64}$/;
export const validId = (s: unknown): s is string =>
  typeof s === "string" && idPattern.test(s);
const uid = () => randomBytes(32).toString("hex");
const directory = (mode: string, id = "") => "published/" + mode + "/" + id;
const imageKey = (mode: string, id: string, name: string) =>
  "listing-media/" + mode + "/" + id + "/" + name + ".webp";
export type Directory = {
  owners(mode: string, id?: string): Promise<{ id: string; owner: string }[]>;
  link(mode: string, id: string, owner: string): Promise<void>;
  save(mode: string, id: string, name: string, body: Buffer): Promise<void>;
};
export const directoryStore: Directory = {
  async owners(mode, id) {
    const entries: { id: string; owner: string }[] = [];
    let cursor: string | undefined;
    do {
      const result = await list({
        prefix: directory(mode, id ? id + "/" : ""),
        cursor,
        limit: 500,
      });
      for (const blob of result.blobs) {
        const [, , key, owner] = blob.pathname.split("/");
        if (validId(key) && validId(owner)) entries.push({ id: key, owner });
      }
      cursor = result.hasMore ? result.cursor : undefined;
    } while (cursor);
    return entries;
  },
  async link(mode, id, owner) {
    await put(directory(mode, id) + "/" + owner, "1", {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
    });
  },
  async save(mode, id, name, body) {
    await put(imageKey(mode, id, name), body, {
      access: "private",
      contentType: "image/webp",
      addRandomSuffix: false,
    });
  },
};
export async function media(config: Config, card: Card, key: string) {
  if (!validId(key) || !card.photos.includes(key)) return null;
  const result = await get(imageKey(config.mode, card.id, key), {
    access: "private",
    useCache: false,
  });
  return result?.statusCode === 200 ? result.stream : null;
}
export function eligible(state: State, mode: string) {
  return (
    state.status === "active" &&
    !state.hold &&
    !!state.subscription &&
    (mode === "test" || state.paidConfirmed === true) &&
    Number(state.periodEnd) > Date.now() / 1000
  );
}
export function visible(state: State, mode: string) {
  return eligible(state, mode) && state.publication?.visibility === "published";
}
// Only the inquiry handler needs the private recipient. Public callers
// receive the explicit card and ownership projection below.
export async function inboxListing(
  config: Config | null,
  id: string,
  req: NextRequest,
) {
  return (await listingRecords(config, id, req))[0];
}
export async function market(
  config: Config | null,
  id?: string,
  req?: NextRequest,
) {
  return (await listingRecords(config, id, req)).map(({ card, owner }) => ({
    card,
    owner,
  }));
}
async function listingRecords(
  config: Config | null,
  id?: string,
  req?: NextRequest,
) {
  if (!config || (id !== undefined && !validId(id))) return [];
  const { mode, store } = config;
  const entries = await (config.directory || directoryStore).owners(mode, id);
  const secret = req?.cookies.get(
    (req.nextUrl.protocol === "https:" ? "__Host-" : "") +
      "dealovr-billing-" +
      mode,
  )?.value;
  const viewer = validId(secret)
    ? createHash("sha256").update(secret).digest("hex")
    : "";
  const found: { card: Card; owner: boolean; sellerEmail?: string }[] = [];
  // Directory entries are private pointers only. Recheck the authoritative
  // subscription and visibility on each read, including image requests.
  for (let i = 0; i < entries.length; i += 12) {
    await Promise.all(
      entries.slice(i, i + 12).map(async (entry) => {
        const record = await store.read(
          "billing/" + mode + "/" + entry.owner + ".json",
        );
        const state = record?.data;
        const content = state?.publication?.content;
        if (
          !state ||
          !content ||
          content.id !== entry.id ||
          !visible(state, mode)
        )
          return;
        const tier =
          state.plan === "Premium Annual" ? 2 : state.plan === "Annual" ? 1 : 0;
        found.push({
          card: { ...content, tier },
          owner: viewer === entry.owner,
          sellerEmail: state.sellerEmail,
        });
      }),
    );
  }
  return found.sort(
    (a, b) =>
      b.card.tier - a.card.tier || b.card.publishedAt - a.card.publishedAt,
  );
}
export class InvalidPublication extends Error {}
function field(value: unknown, limit: number, required = false) {
  if (!required && (value == null || value === "")) return "";
  if (
    typeof value !== "string" ||
    value.length > limit ||
    (required && !value.trim())
  )
    throw new InvalidPublication("Check your listing fields and try again.");
  return value.trim();
}
export async function prepare(
  config: Config,
  owner: string,
  previous: Publication | undefined,
  raw: unknown,
): Promise<Publication> {
  if (!raw || typeof raw !== "object")
    throw new InvalidPublication("Check your listing.");
  const input = raw as Record<string, unknown>;
  const title = field(input.title, 100, true),
    summary = field(input.summary, 1000, true),
    industry = field(input.industry, 100, true),
    state = field(input.state, 2);
  const price = input.price;
  if (
    typeof price !== "number" ||
    !Number.isSafeInteger(price) ||
    price < 1 ||
    price > 99999999999 ||
    (state && !/^[A-Z]{2}$/.test(state))
  )
    throw new InvalidPublication("Check your asking price and location.");
  const details: Details = {};
  for (const key of [
    "description",
    "model",
    "financials",
    "highlights",
    "growth",
    "training",
  ] as const) {
    const v = field(input[key], 3000);
    if (v) details[key] = v;
  }
  const directory = config.directory || directoryStore,
    id = previous?.content.id || uid(),
    photos: string[] = [];
  const images = input.photos ?? [];
  if (!Array.isArray(images) || images.length > 5)
    throw new InvalidPublication("Choose up to five photos.");
  const buffers: Buffer[] = [];
  for (const src of images) {
    if (
      typeof src !== "string" ||
      src.length > 1000000 ||
      !/^data:image\/(png|jpeg|webp);base64,/.test(src)
    )
      throw new InvalidPublication("Choose a JPEG, PNG or WebP under 700 KB.");
    const bytes = Buffer.from(src.slice(src.indexOf(",") + 1), "base64");
    try {
      const img = sharp(bytes, { limitInputPixels: 30000000 });
      const info = await img.metadata();
      if (!["jpeg", "png", "webp"].includes(info.format)) throw Error();
      buffers.push(
        await img
          .rotate()
          .resize({
            width: 1400,
            height: 1100,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 82 })
          .toBuffer(),
      );
    } catch {
      throw new InvalidPublication("One of the photos could not be opened.");
    }
  }
  for (const body of buffers) {
    const key = uid();
    await directory.save(config.mode, id, key, body);
    photos.push(key);
  }
  if (!previous) await directory.link(config.mode, id, owner);
  return {
    visibility: "published",
    content: {
      id,
      title,
      summary,
      price,
      industry,
      state,
      details,
      photos,
      publishedAt: previous?.content.publishedAt || Date.now(),
    },
  };
}
