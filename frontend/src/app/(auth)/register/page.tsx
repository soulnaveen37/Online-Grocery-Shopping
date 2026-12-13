"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "motion/react";
import { Loader2 } from "lucide-react";
import { Suspense } from "react";
import { toast } from "sonner";
import AuthShell from "@/components/auth/AuthShell";
import SocialButtons from "@/components/auth/SocialButtons";
import { Field, PasswordInput, TextInput } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { useRegister } from "@/hooks/queries";
import { ApiError } from "@/lib/api";
import { safeNext } from "@/lib/safeNext";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.email("Enter a valid email"),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a 10-digit mobile number").or(z.literal("")),
  password: z
    .string()
    .min(8, "At least 8 characters")
    .regex(/[A-Za-z]/, "Include a letter")
    .regex(/\d/, "Include a number"),
});
type Values = z.infer<typeof schema>;

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}

function RegisterForm() {
  const params = useSearchParams();
  const router = useRouter();
  const next = safeNext(params.get("next"));
  const reg = useRegister();
  const { register, handleSubmit, formState, setError, control } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { phone: "" } });
  const pw = useWatch({ control, name: "password" }) ?? "";
  const score = strength(pw);

  const onSubmit = (v: Values) =>
    reg.mutate(
      { ...v, phone: v.phone || undefined },
      {
        onSuccess: (u) => {
          toast.success(`Welcome to FreshCart, ${u.name.split(" ")[0]}!`);
          router.replace(next);
        },
        onError: (e) => {
          if (e instanceof ApiError && e.status === 409) setError("email", { message: "An account with this email already exists" });
          else if (e instanceof ApiError && Object.keys(e.fieldErrors).length)
            Object.entries(e.fieldErrors).forEach(([k, m]) => setError(k as keyof Values, { message: m }));
          else toast.error(e instanceof ApiError ? e.message : "Sign up failed");
        },
      },
    );

  return (
    <AuthShell title="Create your account" subtitle="Join FreshCart and get 20% off your first order.">
      <SocialButtons next={next} />
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Full name" htmlFor="name" error={formState.errors.name?.message}>
          <TextInput id="name" autoComplete="name" placeholder="Asha Kumar" invalid={!!formState.errors.name} {...register("name")} />
        </Field>
        <Field label="Email" htmlFor="email" error={formState.errors.email?.message}>
          <TextInput id="email" type="email" autoComplete="email" placeholder="you@example.com" invalid={!!formState.errors.email} {...register("email")} />
        </Field>
        <Field label="Mobile (optional)" htmlFor="phone" error={formState.errors.phone?.message}>
          <TextInput id="phone" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="9876543210" invalid={!!formState.errors.phone} {...register("phone")} />
        </Field>
        <Field label="Password" htmlFor="password" error={formState.errors.password?.message} hint="8+ characters with a letter and a number">
          <PasswordInput id="password" autoComplete="new-password" placeholder="••••••••" invalid={!!formState.errors.password} {...register("password")} />
          <div className="flex gap-1.5 pt-1" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <motion.div
                  className={score <= 1 ? "h-full bg-destructive" : score === 2 ? "h-full bg-amber-500" : "h-full bg-green-500"}
                  initial={false}
                  animate={{ width: i < score ? "100%" : "0%" }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              </div>
            ))}
          </div>
        </Field>
        <Button type="submit" size="xl" className="h-12 w-full text-base" disabled={reg.isPending}>
          {reg.isPending && <Loader2 className="animate-spin" />} Create account
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href={`/login${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterForm />
    </Suspense>
  );
}
