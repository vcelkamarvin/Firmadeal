import { market } from "../core/data";
export default function sitemap() {
  return market.demo
    ? []
    : ["", "/sell", "/pricing", "/valuation", "/financing", "/resources"].map(
        (path) => ({ url: "https://" + market.domain + path }),
      );
}
