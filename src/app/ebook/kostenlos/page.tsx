import Book from "../Book";
export const metadata = {
  title: "Firma verkaufen | Kostenloser Kurzratgeber",
  description:
    "Drei Arbeitsblätter für den Firmenverkauf als kostenloses PDF per E-Mail.",
  alternates: { canonical: "/ebook/kostenlos" },
};
export default function Page() {
  return <Book free />;
}
