import Link from "next/link";
import Logo from "@/components/layout/Logo";

export default function NotFound() {
  return (
    <div className="grid min-h-svh place-items-center px-6 text-center">
      <div>
        <Logo className="justify-center" />
        <p className="mt-10 text-7xl font-extrabold text-primary">404</p>
        <h1 className="mt-2 text-2xl font-extrabold">This aisle is empty</h1>
        <p className="mt-2 text-muted-foreground">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
        <Link href="/" className="mt-8 inline-flex h-11 items-center rounded-xl bg-primary px-6 font-semibold text-primary-foreground">
          Back to the store
        </Link>
      </div>
    </div>
  );
}
