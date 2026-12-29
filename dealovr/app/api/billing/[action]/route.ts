import { NextRequest } from "next/server";
import { configuration, handleBilling } from "../../../../core/billing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function route(
  req: NextRequest,
  context: { params: Promise<{ action: string }> },
) {
  return handleBilling(req, (await context.params).action, configuration());
}
export { route as GET, route as POST };
