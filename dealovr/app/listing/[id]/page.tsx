import { notFound } from "next/navigation";
import { market } from "../../../core/publishing";
import { configuration } from "../../../core/billing";
import App from "../../ui";
export const dynamic = "force-dynamic";
export default async function Listing({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [result] = await market(configuration(), id);
  if (!result) notFound();
  return <App path={["listing", id]} query={{}} listing={result.card} />;
}
