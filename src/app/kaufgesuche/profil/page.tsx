import Directory from "../Directory";
export const metadata = {
  title: "Suchprofil erstellen",
  robots: { index: false, follow: false },
};
export default function Page() {
  return <Directory editor />;
}
