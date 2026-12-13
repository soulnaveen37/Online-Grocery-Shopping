"use client";

import { useProviders } from "@/hooks/queries";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z" />
    </svg>
  );
}

function GithubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.4-5.27 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

/** OAuth2 buttons — only rendered for providers the backend has configured. */
export default function SocialButtons({ next }: { next: string }) {
  const { data: providers } = useProviders();
  if (!providers || providers.length === 0) return null;

  const go = (p: string) => {
    sessionStorage.setItem("fc:next", next);
    // Full-page navigation on purpose: /oauth2/* is a Spring Security endpoint (proxied), not a Next.js route.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `/oauth2/authorization/${p}`;
  };

  return (
    <>
      <div className="grid gap-3">
        {providers.includes("google") && (
          <button type="button" onClick={() => go("google")} className="flex h-12 items-center justify-center gap-3 rounded-xl border border-border bg-background font-semibold transition hover:bg-muted active:scale-[0.98]">
            <GoogleIcon /> Continue with Google
          </button>
        )}
        {providers.includes("github") && (
          <button type="button" onClick={() => go("github")} className="flex h-12 items-center justify-center gap-3 rounded-xl bg-[#24292f] font-semibold text-white transition hover:bg-[#24292f]/90 active:scale-[0.98]">
            <GithubIcon /> Continue with GitHub
          </button>
        )}
      </div>
      <div className="my-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
      </div>
    </>
  );
}
