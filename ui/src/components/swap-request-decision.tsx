"use client";

import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { swapTerms, type Exchange } from "@/lib/swap-terms";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { ReviewContent, SwapDiagram } from "./swap-diagram";
import { Alert, AlertTitle } from "./ui/alert";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { useConvexActionState } from "./use-convex-mutation-state";

type DecisionRequest = Exchange & {
  requestId: Id<"swap_requests">;
  isCompleted: boolean;
};

function DeclineMenu({ disabled, isDeclining, onDecline }: {
  disabled: boolean;
  isDeclining?: boolean;
  onDecline: (disableCourse: boolean) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={
        <Button variant="outline" className="h-11 flex-1" disabled={disabled}>
          {isDeclining && <Loader2 className="animate-spin" />}
          Decline
        </Button>
      } />
      <DropdownMenuContent side="top" align="start" className="w-72 max-w-[calc(100vw-2rem)]">
        <DropdownMenuItem onClick={() => onDecline(false)}>
          <div className="flex flex-col gap-0.5">
            <span>Decline This Request</span>
            <span className="text-xs text-muted-foreground">
              Your other requests for this course stay active.
            </span>
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onClick={() => onDecline(true)}>
          <div className="flex flex-col gap-0.5">
            <span>Decline and Disable Course Requests</span>
            <span className="text-xs text-muted-foreground">
              Also declines all other requests for this course.
            </span>
          </div>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function DecisionPass({ request, warning, unavailable }: {
  request: DecisionRequest;
  warning?: string;
  unavailable?: boolean;
}) {
  const decide = useAction(api.actions.handleSwapRequestDecision);
  const state = useConvexActionState(async (action: "accept" | "decline", disable = false) => {
    const result = await decide({
      action,
      shouldMarkAsSwappedIfDecline: disable,
      requestId: request.requestId,
    });
    return { result, action };
  });
  const current = state.data?.result ?? request;
  const { viewer, waiting } = swapTerms(current);
  const closed = unavailable && !current.isCompleted && !state.isPending;
  const canDecide = !closed && !current.isCompleted && !viewer.hasAccepted && !state.isSuccess;
  return (
    <ReviewContent exchange={current} isCompleted={current.isCompleted}>
      {state.error && <Alert variant="destructive"><AlertTitle>{state.error}</AlertTitle></Alert>}
      {state.data && (
        <Alert variant="success">
          <AlertTitle>{state.data.action === "accept"
            ? "Request accepted successfully." : "Request declined successfully."}</AlertTitle>
        </Alert>
      )}
      {canDecide ? (
        <>
          {warning && <Alert variant="warning"><AlertTitle>{warning}</AlertTitle></Alert>}
          <div className="flex gap-3">
            <DeclineMenu
              disabled={state.isPending}
              onDecline={disableCourse => state.handle("decline", disableCourse)}
            />
            <Button className="h-11 flex-1" disabled={state.isPending} onClick={() => state.handle("accept")}>
              {state.isPending && <Loader2 className="animate-spin" />} Accept
            </Button>
          </div>
        </>
      ) : (
        <div role="status" className="text-muted-foreground wrap-anywhere">
          {closed ? "This request is no longer pending." :
            !current.isCompleted ? `Waiting for ${waiting.join(" and ")}` :
            waiting.length === 0 ? "Coordinate on Telegram and finish the swap in STARS." :
            !state.data && "Request declined."}
        </div>
      )}
    </ReviewContent>
  );
}

export function SwapRequestDecision({ request, encryptedPayload }: {
  request: FunctionReturnType<typeof api.actions.getSwapRequestByEncryptedPayload>;
  encryptedPayload: string;
}) {
  const [lastAction, setLastAction] = useState<"accept" | "decline" | null>(null);
  const decide = useAction(api.actions.handleSwapRequestDecisionByEncryptedPayload);
  const state = useConvexActionState(decide);
  const current = state.data ?? request;
  const { viewer, waiting } = swapTerms(current);
  const isDisabled = state.isPending || current.isCompleted || viewer.hasAccepted;

  let status = <Badge variant="warning">Pending</Badge>;
  if (current.isCompleted && waiting.length === 0) {
    status = <Badge variant="success">Completed</Badge>;
  } else if (current.isCompleted) {
    status = <Badge variant="declined">Declined</Badge>;
  }

  function handle(action: "accept" | "decline", disableCourse = false) {
    setLastAction(action);
    state.handle({ encryptedPayload, action, shouldMarkAsSwappedIfDecline: disableCourse });
  }

  return (
    <div className="h-screen-safe flex w-full flex-col">
      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-8 lg:py-12">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">
          <h1 className="max-w-md text-xl font-bold tracking-tight wrap-anywhere lg:text-2xl">
            {current.course.code} {current.course.name} Swap Request
          </h1>
          {status}
          <div className="mt-5">
            <SwapDiagram exchange={current} isCompleted={current.isCompleted} large />
          </div>
        </div>
      </main>

      <div className="border-t bg-card px-4 pt-4 pb-12">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">
          {state.error && (
            <Alert variant="destructive"><AlertTitle>{state.error}</AlertTitle></Alert>
          )}
          {state.isSuccess && (
            <Alert variant="success">
              <AlertTitle>
                {lastAction === "accept"
                  ? "Request accepted successfully."
                  : "Request declined successfully."}
              </AlertTitle>
            </Alert>
          )}
          <div className="flex gap-3">
            <DeclineMenu
              disabled={isDisabled}
              isDeclining={state.isPending && lastAction === "decline"}
              onDecline={disableCourse => handle("decline", disableCourse)}
            />
            <Button className="h-11 flex-1" disabled={isDisabled} onClick={() => handle("accept")}>
              {state.isPending && lastAction === "accept" && <Loader2 className="animate-spin" />}
              Accept
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
