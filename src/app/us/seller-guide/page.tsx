import Edition from "./edition";
export const metadata = {
  robots: { index: false, follow: false },
  title: "Selling Your Business | US seller's guide",
};
export default function Page() {
  return <Edition free={false} />;
}
