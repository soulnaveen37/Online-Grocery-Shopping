"use client";

import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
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

/** Renders children only for signed-in users; otherwise redirects to /login?next=… */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const status = useAppSelector((s) => s.auth.status);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "anonymous") router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [status, router, pathname]);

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

  if (status !== "authenticated") return <Spinner />;
  if (user?.role !== "ADMIN")
    return <EmptyState icon={ShieldAlert} title="Admins only" description="Your account doesn't have access to the admin dashboard." action={{ label: "Back to shop", href: "/" }} />;
  return <>{children}</>;
}
