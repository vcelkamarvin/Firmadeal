"use client";
import { Admin } from "./admin";
import { Session, useSession } from "./state";
export default function Internal({ name }: { name: string }) {
  const session = useSession();
  return (
    <Session.Provider value={session}>
      <Admin name={name} />
    </Session.Provider>
  );
}
