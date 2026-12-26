import Image from "next/image";
import type { ReactNode } from "react";
import { getAuth } from "@/lib/microsoft-auth";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { SignInButton } from "@/components/sign-in-button";
import {
  OnboardingForm,
  SetProfileForm,
  VerifyTelegramForm,
} from "@/components/onboard-form";
import { redirect } from "next/navigation";
import { ALLOWED_DOMAINS, getDefaultUsername } from "@/lib/user";
import Link from "next/link";

function OnboardingStep({
  illustration,
  children,
}: {
  illustration: "signup" | "link-telegram" | "set-profile";
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-8 lg:flex-row lg:justify-between">
      <div className="flex w-full max-w-md flex-col gap-6">{children}</div>
      <div className="relative h-96 w-full max-w-lg lg:h-[min(70svh,36rem)]">
        <Image
          src={`/${illustration}-light.png`}
          alt=""
          fill
          unoptimized
          className="block object-contain dark:hidden"
        />
        <Image
          src={`/${illustration}-dark.png`}
          alt=""
          fill
          unoptimized
          className="hidden object-contain dark:block"
        />
      </div>
    </div>
  );
}

function SignInToMicrosoft({ errorMessages }: { errorMessages: string[] }) {
  return (
    <OnboardingStep illustration="signup">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Hey! 👋</h1>
        <p className="text-muted-foreground">Let&apos;s get you onboarded!</p>
      </div>
      <h2 className="text-lg font-semibold">
        Firstly, sign in with your @e.ntu.edu.sg account.
      </h2>
      {errorMessages.map((error, index) => (
        <Alert variant="destructive" key={index}>
          <AlertTitle>{error}</AlertTitle>
        </Alert>
      ))}
      <div>
        <SignInButton callbackUrl="/onboard" />
        <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
          By signing in, you agree to our{" "}
          <Link href="/tos" className="text-foreground underline underline-offset-4" target="_blank" rel="noopener noreferrer">
            Terms of Service
          </Link>.
        </p>
      </div>
    </OnboardingStep>
  );
}

function VerifyTelegram() {
  return (
    <OnboardingStep illustration="link-telegram">
      <h1 className="text-3xl font-bold tracking-tight">Next, let&apos;s link your Telegram account.</h1>
      <VerifyTelegramForm />
    </OnboardingStep>
  );
}

function SetProfile({ defaultUsername }: { defaultUsername?: string }) {
  return (
    <OnboardingStep illustration="set-profile">
      <h1 className="text-3xl font-bold tracking-tight">Lastly, tell us about yourself.</h1>
      <SetProfileForm defaultUsername={defaultUsername} />
    </OnboardingStep>
  );
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
  }>;
}) {
  let errorMessages = [];
  const { error } = await searchParams;
  if (error) {
    if (error === "email_not_allowed") {
      errorMessages.push(
        "Oh no! Please sign in with your @e.ntu.edu.sg account."
      );
    } else {
      errorMessages.push(error);
    }
  }

  const auth = await getAuth();
  if (auth) {
    const isAllowedDomain = ALLOWED_DOMAINS.some((domain) =>
      auth.email.endsWith(domain)
    );
    if (!isAllowedDomain) {
      errorMessages.push(
        "Oh no! Please sign in with your @e.ntu.edu.sg account."
      );
    }
  }

  if (!auth) {
    return (
      <main className="h-screen-safe overflow-y-auto">
        <div className="flex min-h-full items-center px-6 py-8 pb-[calc(2rem+var(--safe-bottom))]">
          <SignInToMicrosoft errorMessages={errorMessages} />
        </div>
      </main>
    );
  }

  let accountSetup = auth.accountSetup.type;
  if (accountSetup === "complete") {
    redirect("/swap");
  }

  if (accountSetup === "not_setup") {
    accountSetup = "telegram_not_setup";
  }

  return (
    <main className="h-screen-safe overflow-y-auto">
      <div className="flex min-h-full items-center px-6 py-8 pb-[calc(2rem+var(--safe-bottom))]">
        <OnboardingForm
          verifyTelegramNode={<VerifyTelegram />}
          selectSchoolNode={
            <SetProfile
              defaultUsername={
                auth.accountSetup.type === "not_setup"
                  ? getDefaultUsername(auth.microsoftUsername ?? "")
                  : auth.accountSetup.username
              }
            />
          }
          defaultAccountSetup={accountSetup}
        />
      </div>
    </main>
  );
}
