import Edition from "../edition";
import { bookMeta } from "@/lib/book-metadata";
export const metadata = bookMeta(true, true, false);
export default function Page() {
  return <Edition free />;
}
