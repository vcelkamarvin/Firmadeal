import Buyer from "@/app/kaufguide/Buyer";
import { bookMeta } from "@/lib/book-metadata";
export const metadata = bookMeta(true, true, true);
export default function Page() {
  return <Buyer us={true} free={true} />;
}
