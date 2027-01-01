export const dynamic = "force-dynamic";
import Book from "./Book";
import { bookMeta } from "@/lib/book-metadata";
export const metadata = bookMeta(false, false, false);
export default function Page() {
  return <Book free={false} />;
}
