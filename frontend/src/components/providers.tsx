"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Provider as ReduxProvider } from "react-redux";
import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";
import { makeStore, useAppDispatch, type AppStore } from "@/store";
import { setUser, clearUser } from "@/store/authSlice";
import { useMe } from "@/hooks/queries";
import { ApiError } from "@/lib/api";

/** Keeps the Redux auth slice in sync with the `me` query. */
function AuthSync() {
  const dispatch = useAppDispatch();
  const { data, isSuccess } = useMe();
  useEffect(() => {
    if (!isSuccess) return;
    dispatch(data ? setUser(data) : clearUser());
  }, [data, isSuccess, dispatch]);
  return null;
}

export default function Providers({ children }: { children: ReactNode }) {
  const [store] = useState<AppStore>(() => makeStore());
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
            retry: (count, err) => !(err instanceof ApiError && err.status < 500) && count < 2,
          },
        },
      }),
  );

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
