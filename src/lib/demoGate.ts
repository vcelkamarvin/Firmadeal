export function allowExamples(
  mode: string | undefined,
  host: string | null,
  location: string | undefined,
  flag: string | undefined,
  hosted: string | undefined,
) {
  return (
    mode === "development" &&
    flag === "synthetic-only" &&
    !hosted &&
    host === "127.0.0.1:3478" &&
    location === "http://127.0.0.1:3478"
  );
}
