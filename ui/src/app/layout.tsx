import { Suspense, type PropsWithChildren } from "react";
import type { Metadata, Viewport } from "next";
import { getLocale } from "next-intl/server";
import { Toaster } from "@/components/ui/sonner";

import "./global.css";
import { verify as jwtVerify } from "jsonwebtoken";
import { Providers } from "@/components/providers";
import { ProfileMenu, ThemeSwitcher } from "@/components/navbar";
import { cn } from "@/lib/utils";
import { Inter } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import {
  AUTH_SESSION_COOKIE,
  fromJwtPayloadToSession,
  getAuth,
} from "@/lib/microsoft-auth";
import { getMockUserEmailFromCookieStore } from "@/lib/mock-user";
import { cookies } from "next/headers";
import { env } from "@/lib/env";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  metadataBase: new URL("https://app.swaphub.ntuscds.com"),
  title: "SwapHub",
  description: "Stop Wasting Time, Use SwapHub!",
  applicationName: "SwapHub",
  authors: [{ name: "SwapHub" }],
  keywords: ["Swap", "Hub", "ntu", "index swapping", "course planning"],
  icons: {
    icon: [
      { url: "/scds-16.png", sizes: "16x16", type: "image/png" },
      { url: "/scds-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: { url: "/scds-apple-touch-icon.png", sizes: "180x180", type: "image/png" },
  },
  verification: {
    google: "4XCpWGlkSydDocPfvf6b1da29Ern8s4OeUVymB3ztNM",
  },
  openGraph: {
    title: "SwapHub — Swap Your Indexes Instantly",
    description: "Stop Wasting Time, Use SwapHub!",
    type: "website",
    locale: "en_US",
    url: "https://swaphub.ntuscds.com",
    images: [
      {
        url: "/banner.png",
        width: 800,
        height: 600,
        alt: "SwapHub thumbnail",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@acrylic125",
    creator: "@acrylic125",
    title: "SwapHub",
    description: "Stop Wasting Time, Use SwapHub!",
    images: ["/banner.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

function Brand() {
  return (
    <Link href="/swap" className="inline-flex items-center gap-2 text-lg font-bold tracking-tight">
      <Image
        src="/scds-apple-touch-icon.png"
        alt=""
        width={32}
        height={32}
        unoptimized
        className="size-8 rounded-lg"
      />
      SwapHub
    </Link>
  );
}

export async function Navbar({ isLoading }: { isLoading: boolean }) {
  const auth = isLoading ? null : await getAuth();
  const cookieStore = await cookies();
  const mockUser = env.NEXT_PUBLIC_ALLOW_MOCK_USER
    ? await getMockUserEmailFromCookieStore(cookieStore, env.ENCRYPTION_KEY)
    : null;
  return (
    <>
      <div className="navbar-height flex items-center justify-between border-b bg-card px-5 lg:hidden">
        <Brand />
        <Sheet>
          <SheetTrigger
            render={
              <Button
                variant="ghost"
                aria-label="Open menu"
                className="size-11 -mr-2"
              >
                <Menu className="size-5" />
              </Button>
            }
          />

          <SheetContent>
            <SheetHeader>
              <SheetTitle>
                <Brand />
              </SheetTitle>
            </SheetHeader>
            <nav className="flex flex-col px-3 text-sm font-medium">
              {[
                ["/swap", "My Swaps"],
                ["/help", "Help"],
                ["/about", "About"],
                ["/tos", "Terms of Service"],
              ].map(([href, label]) => (
                <SheetClose
                  key={href}
                  nativeButton={false}
                  render={<Link href={href} />}
                  className="rounded-lg px-3 py-3 hover:bg-muted"
                >
                  {label}
                </SheetClose>
              ))}
              <a
                href={env.NEXT_PUBLIC_FEEDBACK_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg px-3 py-3 hover:bg-muted"
              >
                Feedback
              </a>
            </nav>
            <SheetFooter>
              <div className="flex flex-row items-center gap-3">
                <ThemeSwitcher />
                <ProfileMenu
                  user={
                    auth && auth.accountSetup.type === "complete"
                      ? {
                          username: auth.accountSetup.username,
                          email: auth.email,
                        }
                      : null
                  }
                  mockUser={mockUser ?? undefined}
                />
              </div>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
      <div className="hidden lg:flex navbar-height bg-card border-b border-border flex-col items-center justify-center">
        <div className="w-full max-w-ui px-4 flex flex-row items-center justify-between">
          <div className="flex flex-row items-center gap-6">
            <Brand />
            <div className="flex items-center gap-5 font-medium text-muted-foreground [&_a:hover]:text-link">
              <Link href="/swap">
                <p className="text-sm">My Swaps</p>
              </Link>

              <Link href="/help">
                <p className="text-sm">Help</p>
              </Link>
              <a
                href={env.NEXT_PUBLIC_FEEDBACK_FORM_URL}
                target="_blank"
                className="text-sm"
              >
                Feedback
              </a>
              <Link href="/about">
                <p className="text-sm">About</p>
              </Link>
              <Link href="/tos">
                <p className="text-sm">TOS</p>
              </Link>
            </div>
          </div>
          <div className="flex flex-row items-center gap-3">
            <ThemeSwitcher />
            <ProfileMenu
              user={
                auth && auth.accountSetup.type === "complete"
                  ? {
                      username: auth.accountSetup.username,
                      email: auth.email,
                    }
                  : null
              }
              mockUser={mockUser ?? undefined}
            />
          </div>
        </div>
      </div>
    </>
  );
}

export default async function RootLayout({ children }: PropsWithChildren) {
  const locale = await getLocale();
  const _cookies = await cookies();

  const session = _cookies.get(AUTH_SESSION_COOKIE);
  let user:
    | {
        id: string;
        email: string;
        name: string;
      }
    | undefined = undefined;
  let authIdentity: string | undefined;
  if (session) {
    try {
      const parsedJwt = jwtVerify(session.value, env.ENCRYPTION_KEY);
      const sessionParsed = fromJwtPayloadToSession(parsedJwt);
      authIdentity = sessionParsed?.email;
      if (sessionParsed && sessionParsed.accountSetup.type !== "not_setup") {
        user = {
          id: sessionParsed.accountSetup.id,
          email: sessionParsed.email,
          name: sessionParsed.accountSetup.username,
        };
      }
    } catch (error) {
      console.warn(error);
    }
  }

  return (
    <html lang={locale} className={cn(inter.variable)} suppressHydrationWarning>
      <body className={cn(inter.variable, "pt-(--safe-top)")}>
        <Providers user={user} authIdentity={authIdentity}>
          <div className="w-full relative z-10">
            {/* Navbar */}
            <Suspense fallback={<Navbar isLoading={true} />}>
              <Navbar isLoading={false} />
            </Suspense>
            {children}
          </div>
          <Toaster richColors />
        </Providers>
      </body>
    </html>
  );
}
