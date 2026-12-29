import Buyer from "@/app/kaufguide/Buyer";
import { bookMeta } from "@/lib/book-metadata";
export const metadata = bookMeta(false, false, true);
export default function Page() {
  return <Buyer us={false} free={false} />;
}
