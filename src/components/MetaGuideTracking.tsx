"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { installGuideTracking } from "@/lib/meta/client";
export default function MetaGuideTracking({ dataset }: { dataset: string | null }) {
  const path = usePathname();
  useEffect(() => {
    if (!dataset || !path) return;
    return installGuideTracking(dataset,path);
  }, [dataset,path]);
  return null;
}
