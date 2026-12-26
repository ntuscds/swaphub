import { env } from "@/lib/env";

async function initializeAnalytics() {
  if (env.NEXT_PUBLIC_E2E_MODE) return;
  const { default: posthog } = await import("posthog-js");
  posthog.init(env.NEXT_PUBLIC_POSTHOG_KEY, {
    api_host: "/relay-AQvm",
    ui_host: env.NEXT_PUBLIC_POSTHOG_HOST,
    defaults: "2026-01-30",
  });
  return posthog;
}

let analytics: ReturnType<typeof initializeAnalytics> | undefined;

export function loadAnalytics() {
  return (analytics ??= initializeAnalytics().catch(() => undefined));
}

export function capture(event: string, properties: Record<string, unknown>) {
  void loadAnalytics().then(client => client?.capture(event, properties));
}
