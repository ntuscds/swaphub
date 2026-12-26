import { ArrowRight } from "lucide-react";
import type { PropsWithChildren } from "react";
import { swapTerms, type Exchange } from "@/lib/swap-terms";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";

export function ReviewDialog({ title, children, onClose }: PropsWithChildren<{
  title: string;
  onClose: () => void;
}>) {
  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#101624] p-3 text-white shadow-2xl sm:max-w-md sm:p-5">
        <DialogTitle className="px-2 pt-1 pr-10 text-base">{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function SwapPass({ exchange, code, children }: PropsWithChildren<{
  exchange: Exchange;
  code: string;
}>) {
  const { viewer, from, to } = swapTerms(exchange);
  return (
    <div className="min-w-0 overflow-hidden rounded-2xl bg-[#1e293e] text-white">
      <div className="p-5 sm:p-7">
        <h2 className="text-2xl font-bold tracking-tight">{code}</h2>
        <p className="mt-1 text-sm text-slate-300 wrap-anywhere">
          {exchange.middleman ? "Three-way swap" : `Direct swap with ${from.username}`}
        </p>
        <div className="relative mt-7">
          <dl className="grid grid-cols-2 items-center gap-8">
            <div className="min-w-0">
              <dt className="text-sm text-slate-300">Give</dt>
              <dd className="mt-1 text-[clamp(1.4rem,7.2vw,2.25rem)] leading-tight font-bold tracking-tight tabular-nums wrap-anywhere">
                {viewer.index}
              </dd>
              {exchange.middleman && <dd className="mt-1 text-sm text-slate-300 wrap-anywhere">To {to.username}</dd>}
            </div>
            <div className="min-w-0 text-right">
              <dt className="text-sm text-slate-300">Receive</dt>
              <dd className="mt-1 text-[clamp(1.4rem,7.2vw,2.25rem)] leading-tight font-bold tracking-tight text-[#a0efda] tabular-nums wrap-anywhere">
                {from.index}
              </dd>
              {exchange.middleman && <dd className="mt-1 text-sm text-slate-300 wrap-anywhere">From {from.username}</dd>}
            </div>
          </dl>
          <ArrowRight aria-hidden className="absolute top-1/2 left-1/2 size-6 -translate-1/2 text-[#a0efda]" />
        </div>
      </div>
      <div aria-hidden className="relative mx-4 border-t border-dashed border-slate-500 before:absolute before:-top-2 before:-left-6 before:size-4 before:rounded-full before:bg-[#101624] after:absolute after:-top-2 after:-right-6 after:size-4 after:rounded-full after:bg-[#101624]" />
      <div className="flex flex-col gap-3 p-5 text-sm sm:p-7">{children}</div>
    </div>
  );
}

export const primaryAction = "h-11 flex-1 bg-[#a0efda] font-semibold text-[#101624] hover:bg-[#c2faeb] active:bg-[#86dbc5]";
export const secondaryAction = "h-11 flex-1 border-slate-500 bg-transparent text-white hover:bg-white/10 hover:text-white aria-expanded:bg-white/10 aria-expanded:text-white";
