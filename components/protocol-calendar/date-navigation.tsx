"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function DateNavigation({ next, previous, selected, view, onToday }: {
  next: string; previous: string; selected: string; view: "week" | "month"; onToday: () => void;
}) {
  const router = useRouter();
  const path = `/calendar/${view}`;
  return <div className="flex items-center gap-1.5">
    <Button variant="outline" size="icon" asChild><Link href={`${path}?date=${previous}`} aria-label={`Previous ${view}`}><ChevronLeft className="size-4" /></Link></Button>
    <label className="relative flex min-h-10 min-w-0 items-center rounded-xl border bg-background px-1 text-sm">
      <span className="sr-only">Jump to date</span>
      <input aria-label="Jump to date" type="date" value={selected} onChange={e => { if (e.target.value) router.push(`${path}?date=${e.target.value}`); }} className="w-[7.1rem] min-w-0 border-0 bg-transparent text-xs outline-none" />
    </label>
    <Button variant="outline" size="icon" asChild><Link href={`${path}?date=${next}`} aria-label={`Next ${view}`}><ChevronRight className="size-4" /></Link></Button>
    <Button size="sm" type="button" onClick={onToday}>Today</Button>
  </div>;
}
