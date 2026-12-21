"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { prepareCategory } from "@/lib/sellerHandoff";

export function DraftLink({category,children}:{category:string;children:ReactNode}) {
  return <Link className="fd-button" href="/sell" onNavigate={()=>prepareCategory(category)}>{children}</Link>;
}
