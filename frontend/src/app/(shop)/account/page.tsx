"use client";

import { motion } from "motion/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { KeyRound, Loader2, MapPin, UserRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import RequireAuth from "@/components/auth/RequireAuth";
import { Field, PasswordInput, TextInput } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAddress, useChangePassword, useUpdateAddress, useUpdateProfile } from "@/hooks/queries";
import { useAppSelector } from "@/store";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "10-digit mobile number").or(z.literal("")),
});
const addressSchema = z.object({
  line1: z.string().trim().min(3, "Enter house / street"),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, "Enter city"),
  state: z.string().trim().min(2, "Enter state"),
  pincode: z.string().trim().regex(/^\d{6}$/, "6-digit pincode"),
});
const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z.string().min(8, "At least 8 characters").regex(/[A-Za-z]/, "Include a letter").regex(/\d/, "Include a number"),
    confirm: z.string(),
  })
  .refine((v) => v.newPassword === v.confirm, { path: ["confirm"], message: "Passwords don't match" });

const onError = (e: unknown) => toast.error(e instanceof ApiError ? e.message : "Something went wrong");

function ProfileForm() {
  const user = useAppSelector((s) => s.auth.user)!;
  const save = useUpdateProfile();
  const f = useForm<z.infer<typeof profileSchema>>({ resolver: zodResolver(profileSchema), defaultValues: { name: user.name, phone: user.phone ?? "" } });
  return (
    <form onSubmit={f.handleSubmit((v) => save.mutate(v, { onSuccess: () => toast.success("Profile updated"), onError }))} className="space-y-4" noValidate>
      <Field label="Full name" htmlFor="name" error={f.formState.errors.name?.message}>
        <TextInput id="name" invalid={!!f.formState.errors.name} {...f.register("name")} />
      </Field>
      <Field label="Email" htmlFor="email" hint={user.provider !== "LOCAL" ? `Signed in with ${user.provider === "GOOGLE" ? "Google" : "GitHub"}` : undefined}>
        <TextInput id="email" value={user.email} disabled className="bg-muted" readOnly />
      </Field>
      <Field label="Mobile" htmlFor="phone" error={f.formState.errors.phone?.message}>
        <TextInput id="phone" type="tel" inputMode="numeric" invalid={!!f.formState.errors.phone} {...f.register("phone")} />
      </Field>
      <Button type="submit" size="xl" disabled={save.isPending || !f.formState.isDirty}>
        {save.isPending && <Loader2 className="animate-spin" />} Save changes
      </Button>
    </form>
  );
}

function AddressForm() {
  const { data: address, isLoading } = useAddress();
  const save = useUpdateAddress();
  const f = useForm<z.infer<typeof addressSchema>>({
    resolver: zodResolver(addressSchema),
    values: address ? { line1: address.line1, line2: address.line2 ?? "", city: address.city, state: address.state, pincode: address.pincode } : undefined,
    defaultValues: { line1: "", line2: "", city: "", state: "", pincode: "" },
  });
  if (isLoading) return <div className="h-64 animate-pulse rounded-2xl bg-muted" />;
  return (
    <form
      onSubmit={f.handleSubmit((v) => save.mutate({ ...v, line2: v.line2 || null, country: "India" }, { onSuccess: () => toast.success("Address saved"), onError }))}
      className="grid gap-4 sm:grid-cols-2"
      noValidate
    >
      <Field label="House / Flat, Street" htmlFor="a1" error={f.formState.errors.line1?.message} className="sm:col-span-2">
        <TextInput id="a1" invalid={!!f.formState.errors.line1} {...f.register("line1")} />
      </Field>
      <Field label="Area / Landmark" htmlFor="a2" className="sm:col-span-2">
        <TextInput id="a2" {...f.register("line2")} />
      </Field>
      <Field label="City" htmlFor="city" error={f.formState.errors.city?.message}>
        <TextInput id="city" invalid={!!f.formState.errors.city} {...f.register("city")} />
      </Field>
      <Field label="State" htmlFor="state" error={f.formState.errors.state?.message}>
        <TextInput id="state" invalid={!!f.formState.errors.state} {...f.register("state")} />
      </Field>
      <Field label="Pincode" htmlFor="pin" error={f.formState.errors.pincode?.message}>
        <TextInput id="pin" inputMode="numeric" invalid={!!f.formState.errors.pincode} {...f.register("pincode")} />
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" size="xl" disabled={save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />} Save address
        </Button>
      </div>
    </form>
  );
}

function PasswordForm() {
  const change = useChangePassword();
  const f = useForm<z.infer<typeof passwordSchema>>({ resolver: zodResolver(passwordSchema), defaultValues: { currentPassword: "", newPassword: "", confirm: "" } });
  return (
    <form
      onSubmit={f.handleSubmit((v) =>
        change.mutate(
          { currentPassword: v.currentPassword, newPassword: v.newPassword },
          {
            onSuccess: () => {
              toast.success("Password changed");
              f.reset();
            },
            onError: (e) => (e instanceof ApiError && e.status === 400 ? f.setError("currentPassword", { message: e.message }) : onError(e)),
          },
        ),
      )}
      className="max-w-md space-y-4"
      noValidate
    >
      <Field label="Current password" htmlFor="cur" error={f.formState.errors.currentPassword?.message}>
        <PasswordInput id="cur" autoComplete="current-password" invalid={!!f.formState.errors.currentPassword} {...f.register("currentPassword")} />
      </Field>
      <Field label="New password" htmlFor="new" error={f.formState.errors.newPassword?.message}>
        <PasswordInput id="new" autoComplete="new-password" invalid={!!f.formState.errors.newPassword} {...f.register("newPassword")} />
      </Field>
      <Field label="Confirm new password" htmlFor="conf" error={f.formState.errors.confirm?.message}>
        <PasswordInput id="conf" autoComplete="new-password" invalid={!!f.formState.errors.confirm} {...f.register("confirm")} />
      </Field>
      <Button type="submit" size="xl" disabled={change.isPending}>
        {change.isPending && <Loader2 className="animate-spin" />} Update password
      </Button>
    </form>
  );
}

function Account() {
  const user = useAppSelector((s) => s.auth.user)!;
  const tabs = [
    { key: "profile", label: "Profile", icon: UserRound },
    { key: "address", label: "Address", icon: MapPin },
    ...(user.provider === "LOCAL" ? [{ key: "password", label: "Password", icon: KeyRound }] : []),
  ];
  const [tab, setTab] = useState("profile");
  const initials = user.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="grid gap-6 md:grid-cols-[240px_1fr]">
      <aside className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
          <Avatar className="size-12">
            {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
            <AvatarFallback className="bg-primary font-bold text-primary-foreground">{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-bold">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <nav className="flex gap-2 overflow-x-auto md:flex-col" role="tablist" aria-label="Account sections">
          {tabs.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={cn("relative flex h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold", tab === t.key ? "text-primary" : "text-foreground/70 hover:bg-muted")}
            >
              {tab === t.key && <motion.span layoutId="account-tab" className="absolute inset-0 rounded-xl bg-accent" />}
              <t.icon className="relative size-4" />
              <span className="relative">{t.label}</span>
            </button>
          ))}
        </nav>
      </aside>
      <motion.section key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-8" role="tabpanel">
        <h2 className="mb-6 text-xl font-extrabold">{tabs.find((t) => t.key === tab)?.label}</h2>
        {tab === "profile" && <ProfileForm />}
        {tab === "address" && <AddressForm />}
        {tab === "password" && <PasswordForm />}
      </motion.section>
    </div>
  );
}

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="mb-6 text-2xl font-extrabold tracking-tight sm:text-3xl">My account</h1>
      <RequireAuth>
        <Account />
      </RequireAuth>
    </div>
  );
}
