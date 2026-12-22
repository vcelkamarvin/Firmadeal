import { google } from "googleapis";
import { SITE } from "./content-config.mjs";

const siteUrl = "sc-domain:firmadeal.de";
function search() {
  const auth = new google.auth.GoogleAuth({
    credentials: JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON),
    scopes: ["https://www.googleapis.com/auth/webmasters"],
  });
  return google.searchconsole({ version: "v1", auth });
}
export function range(now = new Date()) {
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Los_Angeles" }).format(now);
  const ago = (n) => new Date(Date.parse(today) - n * 86400000).toISOString().slice(0, 10);
  return { startDate: ago(28), endDate: ago(1) };
}
export async function queries() {
  try {
    const { data } = await search().searchanalytics.query(
      {
        siteUrl,
        requestBody: {
          ...range(),
          dimensions: ["query"],
          rowLimit: 1000,
          dataState: "final",
        },
      },
      { timeout: 20000 },
    );
    return (data.rows || [])
      .sort((a, b) => b.impressions - a.impressions)
      .map((row) => row.keys[0])
      .filter((q) => /verkauf|nachfolg|unternehmenswert|bewert|kaufpreis|überga|ueberga/i.test(q));
  } catch {
    return [];
  }
}

export async function submit(url, client = search) {
  let sc;
  try {
    sc = client();
    await sc.sitemaps.submit({ siteUrl, feedpath: SITE + "/sitemap.xml" }, { timeout: 20000 });
  } catch {
    return { gsc_status: "failed", index_status: null };
  }
  let index_status = null;
  try {
    const r = await sc.urlInspection.index.inspect(
      {
        requestBody: { inspectionUrl: url, siteUrl, languageCode: "de" },
      },
      { timeout: 20000 },
    );
    index_status = r.data.inspectionResult?.indexStatusResult?.verdict || null;
  } catch {
    /* Submission succeeded even if inspection is unavailable. */
  }
  return { gsc_status: "submitted", index_status };
}
