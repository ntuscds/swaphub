"use client";

import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { swapTerms, type Exchange } from "@/lib/swap-terms";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { primaryAction, secondaryAction, SwapPass } from "./swap-pass";
import { Alert, AlertTitle } from "./ui/alert";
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

export function DecisionPass({ request, code, encryptedPayload, warning, unavailable }: {
  request: DecisionRequest;
  code: string;
  encryptedPayload?: string;
  warning?: string;
  unavailable?: boolean;
}) {
  const decide = useAction(api.actions.handleSwapRequestDecision);
  const decideByLink = useAction(api.actions.handleSwapRequestDecisionByEncryptedPayload);
  const state = useConvexActionState(async (action: "accept" | "decline", disable = false) => {
    const args = { action, shouldMarkAsSwappedIfDecline: disable };
    const result = encryptedPayload
      ? await decideByLink({ ...args, encryptedPayload })
      : await decide({ ...args, requestId: request.requestId });
    return { result, action };
  });
  const current = state.data?.result ?? request;
  const { viewer, waiting } = swapTerms(current);
  const closed = unavailable && !current.isCompleted && !state.isPending;
  const canDecide = !closed && !current.isCompleted && !viewer.hasAccepted && !state.isSuccess;
  return (
    <SwapPass exchange={current} code={code}>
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
            <DropdownMenu>
              <DropdownMenuTrigger render={
                <Button variant="outline" className={secondaryAction} disabled={state.isPending}>
                  Decline
                </Button>
              } />
              <DropdownMenuContent side="top" align="start" className="w-72 max-w-[calc(100vw-2rem)]">
                <DropdownMenuItem onClick={() => state.handle("decline")}>
                  Decline This Request
                </DropdownMenuItem>
                <DropdownMenuItem variant="destructive" onClick={() => state.handle("decline", true)}>
                  <div className="flex flex-col gap-0.5">
                    <span>Decline and Disable Course Requests</span>
                    <span className="text-xs text-muted-foreground">
                      Also declines all other requests for this course.
                    </span>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button className={primaryAction} disabled={state.isPending} onClick={() => state.handle("accept")}>
              {state.isPending && <Loader2 className="animate-spin" />} Accept
            </Button>
          </div>
        </>
      ) : (
        <div role="status" className="text-slate-200 wrap-anywhere">
          {closed ? "This request is no longer pending." :
            !current.isCompleted ? `Waiting for ${waiting.join(" and ")}` :
            waiting.length === 0 ? "Coordinate on Telegram and finish the swap in STARS." :
            !state.data && "Request declined."}
        </div>
      )}
    </SwapPass>
  );
}

export function SwapRequestDecision({ request, encryptedPayload }: {
  request: FunctionReturnType<typeof api.actions.getSwapRequestByEncryptedPayload>;
  encryptedPayload: string;
}) {
  return (
    <main className="h-screen-safe overflow-y-auto bg-[#101624] px-4 py-10 text-white">
      <div className="mx-auto max-w-md space-y-5">
        <h1 className="text-xl font-semibold tracking-tight">Swap request</h1>
        <DecisionPass request={request} code={request.course.code} encryptedPayload={encryptedPayload} />
        <Link href="/swap" className="inline-block text-sm font-medium text-[#a0efda] hover:underline">
          My Swaps
        </Link>
      </div>
    </main>
  );
}
