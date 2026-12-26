import { ArrowLeftRight } from "lucide-react";
import type { PropsWithChildren } from "react";
import { reduceStatus } from "@/lib/swap-request";
import type { Exchange } from "@/lib/swap-terms";
import { cn } from "@/lib/utils";
import { DirectSwapArtboard, ThreeWayCycleArtboard } from "./course-swap-artboard";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";

export function ReviewDialog({ title, children, onClose }: PropsWithChildren<{
  title: string;
  onClose: () => void;
}>) {
  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-md max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:max-w-none max-sm:translate-0 max-sm:rounded-b-none max-sm:duration-200 max-sm:data-open:zoom-in-100 max-sm:data-open:slide-in-from-bottom max-sm:data-closed:zoom-out-100 max-sm:data-closed:slide-out-to-bottom">
        <DialogTitle className="py-4 pr-12 pl-5 text-lg font-bold tracking-tight">{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}

// Only the diagram scrolls, so the actions stay in reach on short screens.
export function ReviewContent({ exchange, isCompleted, children }: PropsWithChildren<{
  exchange: Exchange;
  isCompleted?: boolean;
}>) {
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        <SwapDiagram exchange={exchange} isCompleted={isCompleted} />
      </div>
      <div className="flex shrink-0 flex-col gap-3 border-t bg-card px-5 pt-4 pb-[calc(1.25rem+var(--safe-bottom))]">
        {children}
      </div>
    </>
  );
}

function SwapSide({ person, index, color, isYou, className }: {
  person: Exchange["initiator"];
  index: string;
  color: string;
  isYou: boolean;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 flex-1", className)}>
      <span className={cn("block text-balance wrap-anywhere font-medium", color, isYou && "font-bold")}>
        {isYou ? "You" : person.username}
      </span>
      <span className="text-base font-semibold tabular-nums">{index}</span>
    </div>
  );
}

// Omit `isCompleted` for a match that has not been requested, so nobody shows a status yet.
export function SwapDiagram({ exchange, isCompleted, large }: {
  exchange: Exchange;
  isCompleted?: boolean;
  large?: boolean;
}) {
  const { initiator, target, middleman, iam } = exchange;

  function toArtboard({ index, username, hasAccepted }: Exchange["initiator"]) {
    if (isCompleted === undefined) return { index, username };
    return { index, username, status: reduceStatus(hasAccepted, isCompleted) };
  }

  const you = { initiator, target, middleman }[iam];
  const targetSide = {
    person: target,
    index: target.index,
    color: iam === "target" ? "text-foreground" : "text-muted-foreground",
  };
  let steps = [[{ person: initiator, index: initiator.index, color: "text-link" }, targetSide]];
  if (middleman) {
    // STARS only swaps two people at a time, so the initiator trades with the
    // middleman first, then passes that index on to the target.
    steps = [
      [
        { person: initiator, index: initiator.index, color: "text-link" },
        { person: middleman, index: middleman.index, color: "text-destructive" },
      ],
      [{ person: initiator, index: middleman.index, color: "text-link" }, targetSide],
    ];
  }

  return (
    <div className={cn("flex flex-col gap-5", large && "md:flex-row md:items-center")}>
      <ol aria-label="Swap sequence" className="mx-auto w-full max-w-md divide-y rounded-xl border bg-card text-sm">
        {steps.map(([left, right], i) => (
          <li key={i} className="flex items-center gap-3 px-4 py-3">
            {steps.length > 1 && (
              <span className="font-semibold text-muted-foreground tabular-nums">{i + 1}</span>
            )}
            <SwapSide {...left} isYou={left.person === you} />
            <ArrowLeftRight aria-label="swaps with" className="size-4 shrink-0 text-muted-foreground" />
            <SwapSide {...right} isYou={right.person === you} className="text-right" />
          </li>
        ))}
      </ol>
      {middleman ? (
        <ThreeWayCycleArtboard
          className={cn("h-64", large && "h-80 md:h-88 lg:h-96")}
          iam={iam}
          initiator={toArtboard(initiator)}
          target={toArtboard(target)}
          middleman={toArtboard(middleman)}
        />
      ) : (
        <DirectSwapArtboard
          className={cn("h-44", large && "md:h-52 lg:h-56")}
          iam={iam === "initiator" ? "initiator" : "target"}
          initiator={toArtboard(initiator)}
          target={toArtboard(target)}
        />
      )}
    </div>
  );
}
