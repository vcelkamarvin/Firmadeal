import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { openEdition } from "../src/lib/de48.ts";
import { usMail, openUS } from "../src/lib/us48.ts";
import { bookMail } from "../src/lib/book-funnel.ts";
for (const [locale, fn, mail] of [
  ["us", openUS, usMail],
  ["de", openEdition, bookMail],
]) {
  const bytes = readFileSync("src/lib/" + locale + "48.bin");
  test(locale + " invalid edition key is rejected", () =>
    assert.throws(() => fn(bytes, "0".repeat(64))),
  );
  test(
    locale + " full edition email",
    { skip: !process.env.FD_GUIDE_DE48_V1 },
    () => {
      const pdf = fn(bytes, process.env.FD_GUIDE_DE48_V1),
        msg = mail(pdf);
      assert.equal(msg.attachments[0].content, pdf);
      assert.match(msg.text, /48/);
      assert.match(msg.html, /48/);
      assert.equal(pdf.toString("ascii", 0, 5), "%PDF-");
      assert.throws(() =>
        (locale === "us" ? openEdition : openUS)(
          bytes,
          process.env.FD_GUIDE_DE48_V1,
        ),
      );
    },
  );
}
