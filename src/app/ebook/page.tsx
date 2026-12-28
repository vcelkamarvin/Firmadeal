import Book from "./Book";
export const metadata = {
  title: "Firma verkaufen | Das E-Book von Firmadeal",
  description:
    "48 Seiten mit Fallbeispielen, Käuferfragen und Vorlagen für den Unternehmensverkauf. Unverbindlich vormerken.",
  alternates: { canonical: "/ebook" },
};
export default function Page() {
  return <Book free={false} />;
}
