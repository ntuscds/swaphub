"use client";

import { Skeleton } from "./ui/skeleton";
import {
  AlertTriangleIcon,
  ArrowRight,
  Loader2,
  Pencil,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import Link from "next/link";
import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { ReviewDialog, SwapPass, primaryAction, secondaryAction } from "./swap-pass";
import { DecisionPass } from "./swap-request-decision";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "./ui/badge";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useConvexActionState } from "./use-convex-mutation-state";
import { AcadYear } from "@/lib/acad";
import { capture } from "@/lib/analytics";
import { useStableQueryWithStatus } from "./use-stable-query";
import { getProfileImageUrl } from "@/lib/user";

type CourseRequestAndMatches = FunctionReturnType<
  typeof api.tasks.getCourseRequestAndMatches
>;
type DirectMatch = CourseRequestAndMatches["directMatches"][number];
type ThreeWayCycleMatch =
  CourseRequestAndMatches["threeWayCycleMatches"][number];

type Match = DirectMatch | ThreeWayCycleMatch;

function RequestPass({ code, match, onClose }: {
  code: string;
  match: Match;
  onClose: () => void;
}) {
  const send = useConvexActionState(useAction(api.actions.sendSwapRequest));
  return (
    <SwapPass exchange={match} code={code}>
      {send.error && <Alert variant="destructive"><AlertTitle>{send.error}</AlertTitle></Alert>}
      {send.isSuccess && (
        <Alert variant="success"><AlertTitle>Swap request sent successfully!</AlertTitle></Alert>
      )}
      <div className="flex gap-3">
        <Button className={secondaryAction} variant="outline" onClick={onClose}>Cancel</Button>
        <Button
          className={primaryAction}
          onClick={() => send.handle({
            targetSwapperId: match.target.id,
            middlemanSwapperId: "middleman" in match ? match.middleman.id : undefined,
          })}
          disabled={send.isPending || send.isSuccess}
        >
          {send.isPending && <Loader2 className="animate-spin" />}
          Request Swap
        </Button>
      </div>
    </SwapPass>
  );
}

function matchWarning(match: Match) {
  if ("middleman" in match) return;
  if (!match.theyHaveWhatIWant) return "Their index no longer matches your preferences.";
  if (!match.iHaveWhatTheyWant) return "Your index no longer matches their preferences.";
}

function MatchStatus({ match }: { match: DirectMatch | ThreeWayCycleMatch }) {
  switch (match.status) {
    case "pending":
      return (
        <Badge variant="warning" className="h-auto whitespace-normal text-center">
          {match.iam === "initiator" ? "Pending" : "Requested by Someone!"}
        </Badge>
      );
    case "accepted":
      return <Badge variant="success">Accepted</Badge>;
    case "declined":
      return <Badge variant="declined">Declined</Badge>;
    default:
      return null;
  }
}

function MatchAction({ match }: { match: DirectMatch | ThreeWayCycleMatch }) {
  return (
    <button
      type="button"
      className="inline-flex max-w-full cursor-pointer items-center gap-2 rounded-md font-medium text-link focus-visible:outline-2 focus-visible:outline-ring"
    >
      {match.status ? <MatchStatus match={match} /> : "Review"}
      <ArrowRight aria-hidden className="size-4" />
    </button>
  );
}

export function SwapDirectMatchRow({
  match,
  className,
  onRequestOpen,
}: {
  match: DirectMatch;
  className?: string;
  onRequestOpen?: (id: Id<"swapper">) => void;
}) {
  const isSender = match.iam === "initiator";
  const other = isSender ? match.target : match.initiator;
  const mismatch = !match.isPerfectMatch;

  return (
    <TableRow
      onClick={() => onRequestOpen?.(match.target.id)}
      className={cn("cursor-pointer hover:bg-accent/60", className)}
    >
      <TableCell className="h-14 px-3 text-sm font-semibold lg:text-base">
        <div className="flex items-center gap-2">
          <img
            src={getProfileImageUrl(other.username)}
            alt={other.username}
            className="size-8 rounded-full"
          />
          <span className={cn(mismatch && "text-warning")}>{other.index}</span>
          {mismatch && <AlertTriangleIcon aria-label="Index mismatch" className="size-4 text-warning" />}
        </div>
      </TableCell>
      <TableCell className="h-14 px-3 text-right text-sm">
        <MatchAction match={match} />
      </TableCell>
    </TableRow>
  );
}

export function SwapThreeWayRow({
  match,
  className,
  onRequestOpen,
}: {
  match: ThreeWayCycleMatch;
  className?: string;
  onRequestOpen?: (id: Id<"swapper">, middlemanId: Id<"swapper">) => void;
}) {
  const otherParticipants = useMemo(() => {
    const participants = [];
    if (match.iam !== "initiator") {
      participants.push(match.initiator);
    }
    if (match.iam !== "target") {
      participants.push(match.target);
    }
    if (match.iam !== "middleman") {
      participants.push(match.middleman);
    }
    return participants;
  }, [match]);

  return (
    <TableRow
      onClick={() => onRequestOpen?.(match.target.id, match.middleman.id)}
      className={cn("cursor-pointer hover:bg-accent/60", className)}
    >
      <TableCell className="h-14 px-3 font-semibold text-sm lg:text-base text-foreground">
        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
          {otherParticipants.map((participant) => (
            <div
              className="flex flex-row gap-2 items-center"
              key={participant.id}
            >
              <img
                src={getProfileImageUrl(participant.username)}
                alt={participant.username}
                className="size-8 rounded-full"
              />
              {participant.index}
            </div>
          ))}
        </div>
      </TableCell>
      <TableCell className="h-14 px-3 text-right text-sm">
        <MatchAction match={match} />
      </TableCell>
    </TableRow>
  );
}

export function CourseSwapMatches({
  code,
  acadYear,
}: {
  code: string;
  acadYear: AcadYear;
}) {
  const requestsQueryRes = useStableQueryWithStatus(
    api.tasks.getCourseRequestAndMatches,
    {
      courseCode: code,
      acadYear,
    }
  );
  const [selected, setSelected] = useState<Match | null>(null);
  const [editUrl, setEditUrl] = useState<string>("/swap");
  useEffect(() => {
    if (typeof window === "undefined") return;
    setEditUrl(
      `/swap/${code}/edit?backTo=${encodeURIComponent(window.location.href)}`
    );
  }, [code]);

  // Capture a "check in" each time the user opens this course's swap page.
  // Tracking how often a user comes back (and the gap between visits) helps
  // surface courses where matches are hard to find. We persist the previous
  // check-in timestamp in localStorage so the time delta survives reloads.
  const hasCapturedCheckInRef = useRef(false);
  useEffect(() => {
    hasCapturedCheckInRef.current = false;
  }, [code, acadYear]);
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (hasCapturedCheckInRef.current) return;
    if (requestsQueryRes.status !== "success") return;
    hasCapturedCheckInRef.current = true;

    const storageKey = `findex:course_check_in:${acadYear.ay}:${acadYear.semester}:${code}`;
    const now = Date.now();
    let timeSinceLastCheckInMs: number | null = null;
    try {
      const previousRaw = window.localStorage.getItem(storageKey);
      if (previousRaw) {
        const previous = Number.parseInt(previousRaw, 10);
        if (Number.isFinite(previous) && previous > 0 && previous <= now) {
          timeSinceLastCheckInMs = now - previous;
        }
      }
      window.localStorage.setItem(storageKey, String(now));
    } catch {
      // Ignore storage errors (e.g. private browsing / disabled storage)
    }

    capture("course_check_in", {
      course_code: code,
      acad_year: acadYear,
      time_since_last_check_in_ms: timeSinceLastCheckInMs,
      time_since_last_check_in_seconds:
        timeSinceLastCheckInMs === null
          ? null
          : Math.round(timeSinceLastCheckInMs / 1000),
      is_first_check_in: timeSinceLastCheckInMs === null,
      has_swapped: requestsQueryRes.data?.course.hasSwapped ?? false,
      direct_matches_count: requestsQueryRes.data?.directMatches.length ?? 0,
      three_way_cycle_matches_count:
        requestsQueryRes.data?.threeWayCycleMatches.length ?? 0,
    });
  }, [code, acadYear, requestsQueryRes.status, requestsQueryRes.data]);

  if (requestsQueryRes.status === "error") {
    return (
      <Alert variant="destructive">
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{requestsQueryRes.error.message}</AlertDescription>
      </Alert>
    );
  }
  const requestsQuery = requestsQueryRes.data;

  const active = selected?.status && requestsQuery
    ? [...requestsQuery.directMatches, ...requestsQuery.threeWayCycleMatches]
        .find((match): match is Extract<Match, { requestId: unknown }> =>
          !!match.status && match.requestId === selected.requestId)
    : undefined;

  let directMatchElement = null;
  if (requestsQuery === undefined) {
    directMatchElement = <Skeleton className="h-48 w-full" />;
  } else if (requestsQuery.directMatches.length > 0) {
    const disabled = requestsQuery.course.hasSwapped ?? false;
    directMatchElement = (
      <div className="w-full overflow-hidden rounded-xl border bg-card text-sm">
        <Table className="w-full">
          <TableHeader>
            <TableRow>
              <TableHead className="bg-muted/60 px-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Their Index
              </TableHead>
              <TableHead className="bg-muted/60 px-3 text-right text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Status
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requestsQuery.directMatches.map((rawMatch, index) => {
              return (
                <SwapDirectMatchRow
                  key={rawMatch.initiator.id + rawMatch.target.id}
                  match={rawMatch}
                  className={cn({
                    "opacity-50": disabled,
                    "border-b border-border":
                      index !== requestsQuery.directMatches.length - 1,
                  })}
                  onRequestOpen={() => setSelected(rawMatch)}
                />
              );
            })}
          </TableBody>
        </Table>
      </div>
    );
  }

  let threeWayCycleMatchElement = null;
  if (requestsQuery === undefined) {
    threeWayCycleMatchElement = <Skeleton className="h-48 w-full" />;
  } else if (requestsQuery.threeWayCycleMatches.length > 0) {
    threeWayCycleMatchElement = (
      <div className="w-full overflow-hidden rounded-xl border bg-card text-sm">
        <Table className="w-full">
          <TableHeader>
            <TableRow>
              <TableHead className="bg-muted/60 px-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Their Indexes
              </TableHead>
              <TableHead className="bg-muted/60 px-3 text-right text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Status
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requestsQuery.threeWayCycleMatches.map((rawMatch, index) => {
              return (
                <SwapThreeWayRow
                  key={`${rawMatch.target.id}-${rawMatch.middleman.id}-${index}`}
                  match={rawMatch}
                  onRequestOpen={() => setSelected(rawMatch)}
                />
              );
            })}
          </TableBody>
        </Table>
      </div>
    );
  }

  let yourRequestElement = null;
  if (requestsQuery === undefined) {
    yourRequestElement = <Skeleton className="h-48 w-full" />;
  } else {
    yourRequestElement = (
      <dl className="flex flex-wrap gap-x-8 gap-y-4 rounded-xl border bg-card p-4">
        <div>
          <dt className="text-sm text-muted-foreground">Current index</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums text-link">
            {requestsQuery.course.haveIndex ?? "—"}
          </dd>
        </div>
        <div className="min-w-32 flex-1">
          <dt className="text-sm text-muted-foreground">Wanted indexes</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums">
            {requestsQuery.wantIndexes.join(", ") || "—"}
          </dd>
        </div>
      </dl>
    );
  }

  let hasSwappedEle = null;
  if (requestsQuery?.course.hasSwapped === true) {
    hasSwappedEle = (
      <div className="flex flex-col gap-1 justify-center items-center w-full bg-success-surface border border-success/20 rounded-xl p-2.5 lg:p-4">
        <h2 className="text-base font-bold text-success">
          You have already Swapped!
        </h2>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {hasSwappedEle}
      <div className="flex flex-col gap-2">
        <div className="flex flex-row gap-2 items-center justify-between">
          <h2 className="text-base font-bold lg:text-lg">
            Your Request
          </h2>
          <Link href={editUrl}>
            <Button variant="outline" size="lg">
              <Pencil className="size-3.5" />
              Edit
            </Button>
          </Link>
        </div>

        {yourRequestElement}
      </div>
      {requestsQuery !== undefined &&
        !requestsQuery.course.hasSwapped &&
        requestsQuery?.directMatches.length === 0 &&
        requestsQuery?.threeWayCycleMatches.length === 0 && (
          <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm font-medium text-muted-foreground">
            No matches yet!
          </p>
        )}

      {directMatchElement && (
        <section className="space-y-2">
          <h2 className="text-base font-bold lg:text-lg">Direct Matches</h2>
          {directMatchElement}
        </section>
      )}
      {threeWayCycleMatchElement && (
        <section className="space-y-2">
          <h2 className="text-base font-bold lg:text-lg">3-Way Cycles</h2>
          {threeWayCycleMatchElement}
        </section>
      )}

      {selected && (
        <ReviewDialog
          title={selected.status ? "Swap request" : "Review match"}
          onClose={() => setSelected(null)}
        >
          {selected.status ? (
            <DecisionPass
              code={code}
              request={active ?? selected}
              warning={matchWarning(active ?? selected)}
              unavailable={!active}
            />
          ) : (
            <RequestPass code={code} match={selected} onClose={() => setSelected(null)} />
          )}
        </ReviewDialog>
      )}
    </div>
  );
}
