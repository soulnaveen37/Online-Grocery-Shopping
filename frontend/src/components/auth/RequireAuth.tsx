"use client";

import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert, WifiOff } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { keys } from "@/hooks/queries";
import { useEffect, type ReactNode } from "react";
import { useAppSelector } from "@/store";
import EmptyState from "@/components/cart/EmptyState";

function Spinner() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center" role="status" aria-label="Loading">
      <span className="size-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
    </div>
  );
}

/** Shown when the session check failed (backend unreachable) — retry instead of spinning forever. */
function SessionError() {
  const qc = useQueryClient();
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 px-6 text-center" role="alert">
      <span className="grid size-16 place-items-center rounded-2xl bg-accent text-primary"><WifiOff className="size-7" /></span>
      <div>
        <p className="text-lg font-bold">Couldn&apos;t reach FreshCart</p>
        <p className="text-sm text-muted-foreground">Check your connection — the server may be starting up.</p>
      </div>
      <button type="button" onClick={() => qc.refetchQueries({ queryKey: keys.me })} className="h-11 rounded-xl bg-primary px-6 font-semibold text-primary-foreground">
        Try again
      </button>
    </div>
  );
}

/** Renders children only for signed-in users; otherwise redirects to /login?next=… */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const status = useAppSelector((s) => s.auth.status);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "anonymous") router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [status, router, pathname]);

  if (status === "error") return <SessionError />;
  if (status !== "authenticated") return <Spinner />;
  return <>{children}</>;
}

/** Admin-only content; signed-in non-admins see a 403 state. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { status, user } = useAppSelector((s) => s.auth);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "anonymous") router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [status, router, pathname]);

  if (status === "error") return <SessionError />;
  if (status !== "authenticated") return <Spinner />;
  if (user?.role !== "ADMIN")
    return <EmptyState icon={ShieldAlert} title="Admins only" description="Your account doesn't have access to the admin dashboard." action={{ label: "Back to shop", href: "/" }} />;
  return <>{children}</>;
}
