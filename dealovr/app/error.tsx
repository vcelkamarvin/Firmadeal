"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="wrap page">
      <h1>This page couldn’t load.</h1>
      <button className="primary" onClick={reset}>
        Try again
      </button>{" "}
      <a href="/businesses">Explore all businesses</a>
    </main>
  );
}
