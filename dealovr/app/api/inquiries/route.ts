import { after, NextRequest } from "next/server";
import { handleInquiries } from "../../../core/inquiries";
import { configuration } from "../../../core/billing";
import { inboxListing } from "../../../core/publishing";
import { mailSettings, sendNotice } from "../../../core/notifications";

export const runtime = "nodejs";
export const maxDuration = 30;

export function POST(req: NextRequest) {
  const settings = mailSettings();
  return handleInquiries(
    req,
    undefined,
    (id) => inboxListing(configuration(), id, req),
    settings
      ? (event) =>
          after(async () => {
            await sendNotice(event, settings);
          })
      : undefined,
  );
}
