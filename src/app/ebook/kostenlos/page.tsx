import Book from "../Book";
export const metadata = {
  title: "Firma verkaufen | Kostenloses E-Book",
  description:
    "48 Seiten zu Bewertung, Käufersuche und Übergabe als kostenloses PDF per E-Mail.",
  alternates: { canonical: "/ebook/kostenlos" },
};
export default function Page() {
  return <Book free />;
}
