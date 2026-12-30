// Keep the normal browser print command available for the full article.
export function printWorksheet() {
  const marker = "fd-print-worksheet";
  document.body.classList.add(marker);
  window.addEventListener("afterprint", () => document.body.classList.remove(marker), { once: true });
  window.print();
}
