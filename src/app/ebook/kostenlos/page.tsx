import Book from "../Book";
import { bookMeta } from "@/lib/book-metadata";
export const metadata = bookMeta(false, true, false);
export default function Page() {
  return <Book free />;
}
