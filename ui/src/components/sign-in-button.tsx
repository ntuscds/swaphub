"use client";

import { Button } from "./ui/button";

export function SignInButton({ callbackUrl }: { callbackUrl: string }) {
  return (
    <Button
      type="button"
      size="lg"
      className="w-full h-13 gap-3 rounded-xl border-input bg-white text-base font-semibold text-background-900 shadow-sm hover:bg-background-100 active:bg-background-200"
      onClick={() => {
        window.location.href = `/api/auth/microsoft/login?callbackUrl=${encodeURIComponent(callbackUrl)}`;
      }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="size-5"
        viewBox="0 0 23 23"
      >
        <path fill="#f35325" d="M1 1h10v10H1z" />
        <path fill="#81bc06" d="M12 1h10v10H12z" />
        <path fill="#05a6f0" d="M1 12h10v10H1z" />
        <path fill="#ffba08" d="M12 12h10v10H12z" />
      </svg>
      Sign in with Microsoft
    </Button>
  );
}
