"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

export function ListingShelf({children}: {children: ReactNode}) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({start:true, end:false});

  useEffect(() => {
    const row = track.current;
    if (!row) return;
    function measure() {
      if (!row) return;
      const start = row.scrollLeft <= 1;
      const end = row.scrollLeft + row.clientWidth >= row.scrollWidth - 1;
      setEdges(previous => previous.start === start && previous.end === end ? previous : {start,end});
    }
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    row.addEventListener("scroll", measure, {passive:true});
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", measure);
    };
  }, [children]);

  function move(direction:number) {
    const row = track.current;
    if (!row) return;
    const width = row.firstElementChild?.getBoundingClientRect().width ?? row.clientWidth;
    const stride = width + parseFloat(getComputedStyle(row).columnGap);
    const perPage = Math.max(1, Math.round(row.clientWidth / stride));
    row.scrollBy({left: direction * stride * perPage});
  }

  return <div className="fd-shelf">
    <div className="fd-home-listing-grid" ref={track}>{children}</div>
    {!(edges.start && edges.end) && <div className="fd-shelf-actions">
      <button type="button" aria-label="Vorherige Inserate" disabled={edges.start} onClick={()=>move(-1)}><ArrowLeft size={18}/></button>
      <button type="button" aria-label="Weitere Inserate" disabled={edges.end} onClick={()=>move(1)}><ArrowRight size={18}/></button>
    </div>}
  </div>;
}
