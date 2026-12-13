"use client";

import { useEffect, useState, type ReactNode } from "react";
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Provider as ReduxProvider } from "react-redux";
import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";
import { makeStore, useAppDispatch, type AppStore } from "@/store";
import { setUser, clearUser, setAuthError } from "@/store/authSlice";
import { keys, useMe } from "@/hooks/queries";
import { ApiError } from "@/lib/api";

/** Keeps the Redux auth slice in sync with the `me` query. */
function AuthSync() {
  const dispatch = useAppDispatch();
  const { data, isSuccess, isError } = useMe();
  useEffect(() => {
    if (isSuccess) dispatch(data ? setUser(data) : clearUser());
    else if (isError) dispatch(setAuthError());
  }, [data, isSuccess, isError, dispatch]);
  return null;
}

export default function Providers({ children }: { children: ReactNode }) {
  const [store] = useState<AppStore>(() => makeStore());
  const [queryClient] = useState(() => {
    // Any 401 mid-session (expired or revoked token) signs the user out cleanly:
    // drop every cached query (no data leaks to the next account) and mark "me" as signed out,
    // which makes RequireAuth redirect to /login?next=…
    const onAuthError = (err: unknown) => {
      if (err instanceof ApiError && err.status === 401 && client.getQueryData(keys.me)) {
        client.getQueryCache().clear();
        client.setQueryData(keys.me, null);
      }
    };
    const client: QueryClient = new QueryClient({
        queryCache: new QueryCache({ onError: onAuthError }),
        mutationCache: new MutationCache({ onError: onAuthError }),
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
            retry: (count, err) => !(err instanceof ApiError && err.status < 500) && count < 2,
          },
        },
      });
    return client;
  });

  return (
    <ReduxProvider store={store}>
      <QueryClientProvider client={queryClient}>
        <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 380, damping: 32 }}>
          <AuthSync />
          {children}
          <Toaster position="top-center" richColors closeButton toastOptions={{ className: "rounded-xl" }} />
        </MotionConfig>
      </QueryClientProvider>
    </ReduxProvider>
  );
}
