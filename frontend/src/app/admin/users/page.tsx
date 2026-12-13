"use client";

import { AnimatePresence, motion } from "motion/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ChevronLeft, ChevronRight, Loader2, Search, ShieldCheck, ShieldOff, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, PasswordInput, TextInput } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminUsers, useChangeUserRole, useCreateUser } from "@/hooks/queries";
import { useAppSelector } from "@/store";
import { formatDate } from "@/lib/format";
import { ApiError } from "@/lib/api";
import type { AdminUser, Role } from "@/lib/types";
import { cn } from "@/lib/utils";

const FILTERS: { value: Role | "ALL"; label: string }[] = [
  { value: "ALL", label: "Everyone" },
  { value: "USER", label: "Customers" },
  { value: "ADMIN", label: "Admins" },
];

const PROVIDER_LABEL = { LOCAL: "Email", GOOGLE: "Google", GITHUB: "GitHub" } as const;

const createSchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(100),
  email: z.email("Enter a valid email"),
  password: z.string().min(8, "At least 8 characters").regex(/[A-Za-z]/, "Include a letter").regex(/\d/, "Include a number"),
});
type CreateValues = z.infer<typeof createSchema>;

function initials(name: string) {
  return name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
}

function RoleBadge({ role }: { role: Role }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset", role === "ADMIN" ? "bg-orange-50 text-orange-700 ring-orange-600/20" : "bg-zinc-100 text-zinc-600 ring-zinc-500/20")}>
      {role === "ADMIN" && <ShieldCheck className="size-3.5" />}
      {role === "ADMIN" ? "Admin" : "Customer"}
    </span>
  );
}

function AddAdminDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const create = useCreateUser();
  const f = useForm<CreateValues>({ resolver: zodResolver(createSchema), defaultValues: { name: "", email: "", password: "" } });
  const err = f.formState.errors;

  const submit = f.handleSubmit((v) =>
    create.mutate(
      { ...v, role: "ADMIN" },
      {
        onSuccess: (u) => {
          toast.success(`${u.name} can now sign in as an admin`, { description: u.email });
          f.reset();
          onOpenChange(false);
        },
        onError: (e) => {
          if (e instanceof ApiError && e.status === 409) f.setError("email", { message: e.message });
          else if (e instanceof ApiError && Object.keys(e.fieldErrors).length)
            Object.entries(e.fieldErrors).forEach(([k, m]) => f.setError(k as keyof CreateValues, { message: m }));
          else toast.error(e instanceof ApiError ? e.message : "Couldn't create the account");
        },
      },
    ),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add a new admin</DialogTitle>
          <DialogDescription>Creates a staff account with admin access. Share the starting password privately — they can change it from their account page.</DialogDescription>
        </DialogHeader>
        <form id="add-admin" onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Full name" htmlFor="aname" error={err.name?.message}>
            <TextInput id="aname" invalid={!!err.name} {...f.register("name")} />
          </Field>
          <Field label="Email" htmlFor="aemail" error={err.email?.message}>
            <TextInput id="aemail" type="email" autoComplete="off" invalid={!!err.email} {...f.register("email")} />
          </Field>
          <Field label="Starting password" htmlFor="apass" error={err.password?.message} hint="8+ characters with a letter and a number">
            <PasswordInput id="apass" autoComplete="new-password" invalid={!!err.password} {...f.register("password")} />
          </Field>
        </form>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" size="xl">Cancel</Button>
          </DialogClose>
          <Button type="submit" form="add-admin" size="xl" disabled={create.isPending}>
            {create.isPending ? <Loader2 className="animate-spin" /> : <UserPlus />} Create admin
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminUsers() {
  const me = useAppSelector((s) => s.auth.user);
  const [filter, setFilter] = useState<Role | "ALL">("ALL");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [adding, setAdding] = useState(false);
  const [confirm, setConfirm] = useState<{ user: AdminUser; role: Role } | null>(null);
  const { data, isLoading } = useAdminUsers({ q: q || undefined, role: filter === "ALL" ? undefined : filter, page });
  const changeRole = useChangeUserRole();

  const applyRole = () => {
    if (!confirm) return;
    const { user, role } = confirm;
    changeRole.mutate(
      { id: user.id, role },
      {
        onSuccess: () => {
          toast.success(role === "ADMIN" ? `${user.name} is now an admin` : `${user.name} is now a customer`);
          setConfirm(null);
        },
        onError: (e) => toast.error(e instanceof ApiError ? e.message : "Couldn't change the role"),
      },
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Customers & admins</h1>
          <p className="text-sm text-muted-foreground">Only admins can open the dashboard. Everyone else is a customer.</p>
        </div>
        <Button size="xl" onClick={() => setAdding(true)}>
          <UserPlus /> Add admin
        </Button>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex w-max gap-1 rounded-xl bg-muted p-1">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => { setFilter(f.value); setPage(0); }}
              className={cn("relative h-9 rounded-lg px-4 text-sm font-semibold", filter === f.value ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
            >
              {filter === f.value && <motion.span layoutId="user-filter" className="absolute inset-0 rounded-lg bg-background shadow-sm" />}
              <span className="relative">{f.label}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full lg:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(0); }}
            placeholder="Search name or email"
            aria-label="Search users"
            className="h-11 w-full rounded-xl border border-input bg-background pl-10 pr-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15"
          />
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : !data || data.content.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">No people match.</p>
      ) : (
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {data.content.map((u, i) => {
              const isMe = u.id === me?.id;
              return (
                <motion.li
                  key={u.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar className="size-11">
                      {u.avatarUrl && <AvatarImage src={u.avatarUrl} alt="" />}
                      <AvatarFallback className={cn("font-bold", u.role === "ADMIN" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>{initials(u.name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-bold">{u.name}{isMe && <span className="ml-1 text-xs font-semibold text-muted-foreground">(you)</span>}</p>
                        <RoleBadge role={u.role} />
                      </div>
                      <p className="truncate text-sm text-muted-foreground">{u.email}</p>
                      <p className="text-xs text-muted-foreground">
                        {PROVIDER_LABEL[u.provider]} sign-in · Joined {formatDate(u.createdAt)} · {u.orderCount} order{u.orderCount === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                  <div className="sm:shrink-0">
                    {isMe ? (
                      <span className="text-xs text-muted-foreground">You can&apos;t change your own role</span>
                    ) : u.role === "ADMIN" ? (
                      <Button variant="outline" size="xl" className="w-full sm:w-auto" onClick={() => setConfirm({ user: u, role: "USER" })}>
                        <ShieldOff /> Remove admin
                      </Button>
                    ) : (
                      <Button variant="secondary" size="xl" className="w-full sm:w-auto" onClick={() => setConfirm({ user: u, role: "ADMIN" })}>
                        <ShieldCheck /> Make admin
                      </Button>
                    )}
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" size="icon-xl" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft /></Button>
          <span className="text-sm font-semibold">Page {page + 1} of {data.totalPages}</span>
          <Button variant="outline" size="icon-xl" disabled={page >= data.totalPages - 1} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight /></Button>
        </div>
      )}

      <AddAdminDialog open={adding} onOpenChange={setAdding} />

      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirm?.role === "ADMIN" ? `Make ${confirm?.user.name} an admin?` : `Remove admin access from ${confirm?.user.name}?`}</DialogTitle>
            <DialogDescription>
              {confirm?.role === "ADMIN"
                ? "They'll be able to manage products, orders, messages and other admins. This takes effect immediately."
                : "They'll become a regular customer and lose access to the dashboard immediately."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" size="xl">Cancel</Button>
            </DialogClose>
            <Button size="xl" variant={confirm?.role === "ADMIN" ? "default" : "destructive"} disabled={changeRole.isPending} onClick={applyRole}>
              {changeRole.isPending && <Loader2 className="animate-spin" />} {confirm?.role === "ADMIN" ? "Make admin" : "Remove admin"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
