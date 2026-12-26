"use client";

import type { FunctionReturnType } from "convex/server";
import { ArrowRight, CalendarPlus, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useState } from "react";
import { swapTerms } from "@/lib/swap-terms";
import { getProfileImageUrl } from "@/lib/user";
import { cn } from "@/lib/utils";
import { api } from "../../convex/_generated/api";
import { ReviewDialog } from "./swap-diagram";
import { DecisionPass } from "./swap-request-decision";
import { Badge } from "./ui/badge";
import { Skeleton } from "./ui/skeleton";
import { useQueryWithStatus } from "./use-convex-hooks";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";

type Course = FunctionReturnType<typeof api.tasks.getAllRequests>[number];
type Pending = Course["pending"][number] & { courseName: string };

const list = "divide-y overflow-hidden rounded-2xl border bg-card shadow-xs";
const row = "items-center gap-x-3 p-4 sm:px-5 hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring transition-colors";

function IndexChange({ give, receive }: { give: string; receive: string }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2 font-semibold tabular-nums">
      <span><span className="sr-only">Give </span>{give}</span>
      <ArrowRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      <span className="truncate"><span className="sr-only">Receive </span>{receive}</span>
    </span>
  );
}

function Requests({ pending }: { pending: Pending[] }) {
  const [selected, setSelected] = useState<Pending | null>(null);
  const current = pending.find(r => r.requestId === selected?.requestId);
  const requests = pending.map(request => ({ request, ...swapTerms(request) }))
    .sort((a, b) => Number(a.viewer.hasAccepted) - Number(b.viewer.hasAccepted)
      || b.request.createdAt - a.request.createdAt);
  const count = requests.filter(r => !r.viewer.hasAccepted).length;
  if (!requests.length && !selected) return null;

  return (
    <>
      {requests.length > 0 && (
        <section className="mb-8">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-semibold tracking-tight">Requests</h2>
            {count > 0 && <span className="text-sm font-medium text-link">{count} awaiting your decision</span>}
          </div>
          <ul className={list}>
            {requests.map(({ request, viewer }) => (
              <li key={request.requestId}>
                <button
                  type="button"
                  onClick={() => setSelected(request)}
                  className={cn(row, "grid w-full cursor-pointer grid-cols-[1fr_auto_auto] gap-y-3 text-left sm:grid-cols-[1.2fr_1fr_1fr_auto]")}
                >
                  <span className="contents min-w-0 sm:block">
                    <strong className="font-semibold tracking-tight">{request.code}</strong>
                    <span className="order-1 col-span-3 -mt-2 block truncate text-sm text-muted-foreground sm:mt-1">{request.courseName}</span>
                  </span>
                  <span className="order-1 col-span-3 flex flex-wrap items-center gap-4 font-semibold tabular-nums sm:order-none sm:col-span-1">
                    {[request.initiator, request.target, request.middleman].map(person => person && person !== viewer && (
                      <span key={person.username} className="flex items-center gap-2">
                        <img src={getProfileImageUrl(person.username)} alt={person.username} className="size-8 rounded-full" />
                        {person.index}
                      </span>
                    ))}
                  </span>
                  <Badge variant="warning" className="justify-self-end">
                    {viewer.hasAccepted ? "Pending" : "Requested by Someone!"}
                  </Badge>
                  <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {selected && (
        <ReviewDialog title={`${selected.code} Swap Request`} onClose={() => setSelected(null)}>
          <DecisionPass
            request={current ?? selected}
            unavailable={!current}
            warning={current?.mismatch ? "This index is no longer in your preferences." : undefined}
          />
        </ReviewDialog>
      )}
    </>
  );
}

function courseStatus(course: Course) {
  if (course.type === "swapped") return "Swapped";
  if (course.type === "pending") return <Badge variant="warning">{course.pending.length} pending</Badge>;
  const count = course.directMatchCount;
  return count ? `${count} direct ${count === 1 ? "match" : "matches"}` : "Open";
}

export function MySwaps({ inbox = false }: { inbox?: boolean }) {
  const selected = useSelectedLayoutSegment();
  const res = useQueryWithStatus(api.tasks.getAllRequests);

  if (res.status === "pending") {
    return (
      <div role="status" className="space-y-2">
        <span className="sr-only">Loading swaps…</span>
        {[0, 1, 2].map(i => <Skeleton key={i} className="h-19 rounded-xl" />)}
      </div>
    );
  }
  if (res.status === "error") {
    return (
      <Alert variant="destructive">
        <AlertTitle>Couldn’t load swaps</AlertTitle>
        <AlertDescription>{res.error.message}</AlertDescription>
      </Alert>
    );
  }

  if (!res.data.length) {
    return (
      <div className="rounded-2xl border bg-card px-6 py-12 text-center">
        <CalendarPlus aria-hidden className="mx-auto mb-4 size-9 text-link" />
        <h2 className="font-semibold">No swaps yet</h2>
      </div>
    );
  }

  return (
    <>
      {inbox && <Requests pending={res.data.flatMap(r => r.pending.map(p => ({ ...p, courseName: r.course.name })))} />}
      {inbox && <h2 className="mb-3 text-xl font-semibold tracking-tight">Courses</h2>}
      <ul className={list}>
        {res.data.map(request => (
          <li key={request.course.id}>
            <Link
              href={`/swap/${request.course.code}`}
              prefetch={false}
              aria-current={selected === request.course.code ? "page" : undefined}
              className={cn(row, "flex aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground", inbox && "sm:grid sm:grid-cols-[1.2fr_1fr_1fr_auto]")}
            >
              <div className="min-w-0 flex-1">
                <span className="font-semibold tracking-tight">{request.course.code}</span>
                <p className="mt-1 truncate text-sm text-muted-foreground">{request.course.name}</p>
              </div>
              {inbox && (
                <div className="hidden min-w-0 sm:flex">
                  {!!request.wantIndexes.length && <IndexChange give={request.haveIndex} receive={request.wantIndexes.join(", ")} />}
                </div>
              )}
              <span className={cn("shrink-0 text-right text-sm text-muted-foreground",
                request.type === "swapped" && "text-success",
                request.type === "matches" && request.directMatchCount > 0 && "font-medium text-link")}>
                {courseStatus(request)}
              </span>
              <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
