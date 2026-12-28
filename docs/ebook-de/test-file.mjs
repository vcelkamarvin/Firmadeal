// Fixed, non-commercial PDF. Do not substitute copyrighted pages in a sandbox.
import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const stream =
  "BT /F1 14 Tf 50 700 Td (FIRMADEAL RESEARCH / DE / TEST - KEIN E-BOOK) Tj ET";
const objects = [
  "<< /Type /Catalog /Pages 2 0 R >>",
  "<< /Type /Pages /Count 1 /Kids [3 0 R] >>",
  "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream",
];
let file = "%PDF-1.4\n",
  index = "xref\n0 6\n0000000000 65535 f \n";
objects.forEach((value, i) => {
  index += String(file.length).padStart(10, "0") + " 00000 n \n";
  file += i + 1 + " 0 obj\n" + value + "\nendobj\n";
});
file +=
  index +
  "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" +
  file.length +
  "\n%%EOF\n";
writeFileSync(process.argv[2] || "test-de.pdf", file);
console.log(createHash("sha256").update(file).digest("hex"));
