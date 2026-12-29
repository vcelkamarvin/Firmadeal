import { forwardLead } from "@/lib/firmadeal-capi";

export async function POST(request: Request) {
  return forwardLead(request);
}
