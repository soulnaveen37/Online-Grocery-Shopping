"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "motion/react";
import { Loader2 } from "lucide-react";
import { Suspense, useEffect } from "react";
import { toast } from "sonner";
import AuthShell from "@/components/auth/AuthShell";
import SocialButtons from "@/components/auth/SocialButtons";
import { Field, PasswordInput, TextInput } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { useLogin } from "@/hooks/queries";
import { useAppSelector } from "@/store";
import { ApiError } from "@/lib/api";
import { safeNext } from "@/lib/safeNext";

const schema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});
type Values = z.infer<typeof schema>;

function LoginForm() {
  const params = useSearchParams();
  const router = useRouter();
  const next = safeNext(params.get("next"));
  const login = useLogin();
  const status = useAppSelector((s) => s.auth.status);
  const { register, handleSubmit, formState, setError } = useForm<Values>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (params.get("error") === "oauth") toast.error("Social sign-in failed. Please try again or use email.");
  }, [params]);

  useEffect(() => {
    if (status === "authenticated" && !login.isPending) router.replace(next);
  }, [status, next, router, login.isPending]);

  const onSubmit = (v: Values) =>
    login.mutate(v, {
      onSuccess: (u) => {
        toast.success(`Welcome back, ${u.name.split(" ")[0]}!`);
        router.replace(u.role === "ADMIN" && next === "/" ? "/admin" : next);
      },
      onError: (e) => {
        const msg = e instanceof ApiError ? e.message : "Sign in failed";
        if (e instanceof ApiError && e.status === 401) setError("password", { message: "Incorrect email or password" });
        else toast.error(msg);
      },
    });

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to continue shopping.">
      <SocialButtons next={next} />
      <motion.form
        onSubmit={handleSubmit(onSubmit)}
        animate={formState.errors.password?.message === "Incorrect email or password" ? { x: [0, -10, 10, -6, 6, 0] } : {}}
        transition={{ duration: 0.4 }}
        className="space-y-4"
        noValidate
      >
        <Field label="Email" htmlFor="email" error={formState.errors.email?.message}>
          <TextInput id="email" type="email" autoComplete="email" placeholder="you@example.com" invalid={!!formState.errors.email} {...register("email")} />
        </Field>
        <Field label="Password" htmlFor="password" error={formState.errors.password?.message}>
          <PasswordInput id="password" autoComplete="current-password" placeholder="••••••••" invalid={!!formState.errors.password} {...register("password")} />
        </Field>
        <Button type="submit" size="xl" className="h-12 w-full text-base" disabled={login.isPending}>
          {login.isPending && <Loader2 className="animate-spin" />} Sign in
        </Button>
      </motion.form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to FreshCart?{" "}
        <Link href={`/register${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
