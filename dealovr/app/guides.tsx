import { ArrowUpRight, Check } from "lucide-react";
import "./guides.css";

const books = {
  seller: {
    title: "Selling Your Business",
    audience: "Sellers",
    points: [
      "Set a realistic asking price",
      "Compare the cash you’ll get at closing",
      "Plan the handoff to your buyer",
    ],
    free: "https://www.firmadeal.de/us/seller-guide/free",
    test: "https://www.firmadeal.de/us/seller-guide",
  },
  buyer: {
    title: "Buying a Profitable Business",
    audience: "Buyers",
    points: [
      "Check what the owner really earns",
      "See what’s left after loan payments",
      "Know when to walk away",
    ],
    free: "https://www.firmadeal.de/us/buyer-guide/free",
    test: "https://www.firmadeal.de/us/buyer-guide/start",
  },
} as const;

export function GuideShelf({
  only,
  detailed = false,
}: {
  only?: keyof typeof books;
  detailed?: boolean;
}) {
  const keys: (keyof typeof books)[] = only ? [only] : ["seller", "buyer"];
  return (
    <section
      className={"guideShelf" + (only ? " singleGuide" : "")}
      aria-label="U.S. field guides"
    >
      {keys.map((key) => {
        const book = books[key];
        return (
          <div className={"guideItem " + key} key={key}>
            <div className="bookSpine" aria-hidden="true">
              <b>Dealovr</b>
              <span>{key === "buyer" ? "Buying" : "Selling"}</span>
              <svg width="100%" viewBox="0 0 64 29" fill="none">
                {[0, 5, 10, 15].map((y) => (
                  <path
                    stroke="currentColor"
                    key={y}
                    d={"M0 " + (14 + y) + "L21 " + (5 + y) + "l15 5L64 " + y}
                  />
                ))}
              </svg>
            </div>
            <div className="bookDetails">
              <span className="guideLabel">
                U.S. guide for {book.audience.toLowerCase()} · 48 pages
              </span>
              <h2>{book.title}</h2>
              {detailed && (
                <ul>
                  {book.points.map((point) => (
                    <li key={point}>
                      <Check size={16} aria-hidden="true" />
                      {point}
                    </li>
                  ))}
                </ul>
              )}
              <div className="bookOptions">
                <a
                  className="bookFree"
                  href={book.free}
                  referrerPolicy="no-referrer"
                  aria-label={book.audience + ": get the free PDF by email"}
                >
                  Free PDF <ArrowUpRight size={15} aria-hidden="true" />
                </a>
                <a
                  className="bookTest"
                  href={book.test}
                  referrerPolicy="no-referrer"
                  aria-label={
                    book.audience + ": test $19.99 checkout, no charge"
                  }
                >
                  Test $19.99 <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </div>
              {detailed && (
                <small>
                  Free by email or try checkout without a charge. Both options
                  open on Firmadeal.de.
                </small>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
