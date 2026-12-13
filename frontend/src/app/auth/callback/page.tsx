"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";
import { keys } from "@/hooks/queries";
import { api } from "@/lib/api";
import { safeNext } from "@/lib/safeNext";
import type { User } from "@/lib/types";

/** Landing page after OAuth2 login: the backend already set the JWT cookie. */
export default function OAuthCallback() {
  const router = useRouter();
  const qc = useQueryClient();

  useEffect(() => {
    const next = safeNext(sessionStorage.getItem("fc:next"));
    sessionStorage.removeItem("fc:next");
    api<User>("/api/auth/me")
      .then((u) => {
        qc.setQueryData(keys.me, u);
        toast.success(`Signed in as ${u.name}`);
        router.replace(next);
      })
      .catch(() => router.replace("/login?error=oauth"));
  }, [qc, router]);

  return (
    <div className="grid min-h-svh place-items-center" role="status">
      <div className="flex flex-col items-center gap-4 text-muted-foreground">
        <span className="size-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
        Signing you in…
      </div>
    </div>
  );
}
