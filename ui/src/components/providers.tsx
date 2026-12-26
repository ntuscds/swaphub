"use client";

import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ConvexProviderWithAuth, ConvexReactClient } from "convex/react";
import { ThemeProvider } from "./theme-provider";
import z from "zod";
import { env } from "@/lib/env";
import { loadAnalytics } from "@/lib/analytics";

const convex = new ConvexReactClient(env.NEXT_PUBLIC_CONVEX_URL);
const AuthIdentityContext = createContext<string | undefined>(undefined);

const ConvexTokenResponseSchema = z.object({
  token: z.string().optional(),
});

function useAuthFromProviderMicrosoft() {
  const authIdentity = useContext(AuthIdentityContext);
  const refreshTokenQuery = useQuery({
    enabled: Boolean(authIdentity),
    queryKey: ["refreshToken", authIdentity ?? "anonymous"],
    queryFn: async () => {
      const res = await fetch("/api/convex/token", {
        method: "GET",
        cache: "no-store",
      });
      if (!res.ok) return null;
      const data = ConvexTokenResponseSchema.parse(await res.json());
      return data.token ?? null;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes. Buffer 5mins to avoid race conditions.
    refetchOnWindowFocus: false,
  });

  const refetchAccessToken = useCallback(
    async ({ forceRefreshToken }: { forceRefreshToken: boolean }) => {
      if (forceRefreshToken) {
        const result = await refreshTokenQuery.refetch();
        return result.data ?? null;
      }
      return refreshTokenQuery.data ?? null;
    },
    [refreshTokenQuery.data, refreshTokenQuery.refetch]
  );

  return {
    isLoading: refreshTokenQuery.isLoading,
    isAuthenticated: typeof refreshTokenQuery.data === "string",
    fetchAccessToken: refetchAccessToken,
  };
}

export function Providers({
  children,
  user,
  authIdentity,
}: {
  children: React.ReactNode;
  authIdentity?: string;
  user?: {
    id: string;
    email: string;
    name: string;
  };
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 10 * 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  useEffect(() => {
    if (env.NEXT_PUBLIC_E2E_MODE) return;
    let cancelled = false;
    const start = () => {
      void loadAnalytics().then((client) => {
        if (!cancelled && user) {
          client?.identify(user.id, { email: user.email, name: user.name });
        }
      });
    };
    const timer = window.setTimeout(start, 1500);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [user]);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthIdentityContext.Provider value={authIdentity}>
        <ConvexProviderWithAuth
          client={convex}
          useAuth={useAuthFromProviderMicrosoft}
        >
          <ThemeProvider>{children}</ThemeProvider>
        </ConvexProviderWithAuth>
      </AuthIdentityContext.Provider>
    </QueryClientProvider>
  );
}
