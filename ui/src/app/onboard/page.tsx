import { Timetable } from "@/components/timetable";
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

function SignInToMicrosoft({ errorMessages }: { errorMessages: string[] }) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-8 lg:flex-row-reverse lg:justify-between">
      <div className="flex w-full max-w-[min(80vw,38svh)] justify-center lg:max-w-md lg:[&>svg]:max-w-full">
        <Timetable />
      </div>
      <div className="flex w-full max-w-md flex-col gap-6">
        <h1 className="text-balance text-center text-4xl font-bold tracking-tight lg:text-left lg:text-6xl lg:leading-[1.06]">
          Swap your NTU <span className="text-link">class index.</span>
        </h1>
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
      </div>
    </div>
  );
}

function VerifyTelegram() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <h1 className="text-3xl font-bold tracking-tight">Get requests on Telegram</h1>
      <VerifyTelegramForm />
    </div>
  );
}

function SetProfile({ defaultUsername }: { defaultUsername?: string }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <h1 className="text-3xl font-bold tracking-tight">Set up your profile</h1>
      <SetProfileForm defaultUsername={defaultUsername} />
    </div>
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
