"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import Link from "next/link";
import type { PropsWithChildren } from "react";
import { MySwaps } from "@/components/my-swaps";
import { SwapRequestModal } from "@/components/swap-request-modal";
import { CurrentAcadYear } from "@/lib/acad";
import { cn } from "@/lib/utils";

export default function Layout({ children }: PropsWithChildren) {
  const course = useSelectedLayoutSegment();
  const dashboard = (
    <div className={course ? "mx-auto max-w-xl" : "mx-auto max-w-4xl px-4 py-7 sm:px-8 sm:py-12"}>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-x-2 gap-y-4 sm:gap-x-4">
        <div className="flex flex-col gap-3">
          <h1 className={cn("font-bold tracking-tight", course ? "text-2xl" : "text-3xl sm:text-4xl")}>
            {course ? <Link href="/swap">My Swaps</Link> : "My Swaps"}
          </h1>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span>AY {CurrentAcadYear.ay}</span>{" "}
            <span>Semester {CurrentAcadYear.semester}</span>
          </p>
        </div>
        <SwapRequestModal />
      </div>
      {course ? <MySwaps /> : children}
    </div>
  );

  if (!course) return <main className="h-screen-safe overflow-y-auto pb-(--safe-bottom)">{dashboard}</main>;
  return (
    <main className="mx-auto flex max-w-ui h-screen-safe">
      <aside className="hidden overflow-y-auto border-r p-5 lg:block lg:w-88 xl:w-100">
        {dashboard}
      </aside>
      <div key={course} className="min-w-0 flex-1 overflow-y-auto px-4 pb-[calc(2rem+var(--safe-bottom))] lg:px-6">
        {children}
      </div>
    </main>
  );
}
