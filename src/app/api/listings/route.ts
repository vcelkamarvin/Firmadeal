export function POST() {
  return Response.json({ error: "Bitte /sell verwenden." }, { status: 410 });
}
