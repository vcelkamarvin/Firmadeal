import { config } from "@/lib/firmadeal-ebook";
export const dynamic = "force-dynamic";
import Book from "./Book";
export const metadata = {
  title: "Firma verkaufen | Das E-Book von Firmadeal",
  description:
    "48 Seiten mit Fallbeispielen, Käuferfragen und Vorlagen für den Unternehmensverkauf.",
  alternates: { canonical: "/ebook" },
};
export default function Page() {
  const c = config();
  return (
    <Book
      free={false}
      mode={
        !c
          ? "closed"
          : !c.checkoutEnabled
            ? "drain"
            : c.live
              ? "live"
              : "sandbox"
      }
    />
  );
}
