import "@fontsource-variable/dm-sans";
import "./style.css";
import "./polish.css";
import "@fontsource-variable/source-serif-4/wght-italic.css";
import "./brand.css";
import { production } from "../core/seo";
import "./market-type.css";
export const metadata = {
  title: {
    default: "Dealovr | US businesses for sale",
    template: "%s | Dealovr",
  },
  icons: { icon: "/icon.svg" },
  verification: production()
    ? { google: "SxiJlb-6hiA0wjFS-LoR5VG2quqdDZw5NKLzq8HscTc" }
    : undefined,
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US">
      <body>{children}</body>
    </html>
  );
}
