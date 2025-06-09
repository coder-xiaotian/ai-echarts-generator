"use client";

import { HeroUIProvider, ToastProvider } from "@heroui/react";
import { SessionProvider } from "next-auth/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import request from "@/app/api/_utils/client-request";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      throwOnError: true,
      queryFn: async ({ queryKey, meta, signal }) => {
        const [key, params] = queryKey;
        const method = meta?.method ?? "get";
        const res = await request[method](
          key,
          method === "get"
            ? {
                params,
                signal,
              }
            : params,
          {
            signal,
          }
        );
        return res;
      },
    },
  },
});
export function Providers({ children }) {
  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        <HeroUIProvider className="h-full">
          <ToastProvider />
          {children}
        </HeroUIProvider>
      </QueryClientProvider>
    </SessionProvider>
  );
}
