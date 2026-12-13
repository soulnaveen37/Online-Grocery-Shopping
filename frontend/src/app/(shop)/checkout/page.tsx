"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Banknote, Check, ClipboardList, CreditCard, Loader2, MapPin, ShieldCheck, ShoppingBag, Smartphone } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import RequireAuth from "@/components/auth/RequireAuth";
import CartSummary from "@/components/cart/CartSummary";
import EmptyState from "@/components/cart/EmptyState";
import { Field, TextInput } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAddress, useCart, useCheckout, useUpdateAddress } from "@/hooks/queries";
import { useAppSelector } from "@/store";
import { formatINR } from "@/lib/format";
import { ApiError } from "@/lib/api";
import type { Address, PaymentMethod } from "@/lib/types";
import { cn } from "@/lib/utils";

const addressSchema = z.object({
  line1: z.string().trim().min(3, "Enter house / street"),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, "Enter city"),
  state: z.string().trim().min(2, "Enter state"),
  pincode: z.string().trim().regex(/^\d{6}$/, "6-digit pincode"),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "10-digit mobile number"),
});
type AddressValues = z.infer<typeof addressSchema>;

const STEPS = [
  { key: "address", label: "Address", icon: MapPin },
  { key: "payment", label: "Payment", icon: CreditCard },
  { key: "review", label: "Review", icon: ClipboardList },
] as const;

function Stepper({ step }: { step: number }) {
  return (
    <div className="mb-8">
      <div className="relative flex justify-between">
        <div className="absolute left-5 right-5 top-5 h-1 rounded-full bg-muted" aria-hidden />
        <motion.div
          className="absolute left-5 top-5 h-1 rounded-full bg-primary"
          initial={false}
          animate={{ width: `calc((100% - 2.5rem) * ${step / (STEPS.length - 1)})` }}
          transition={{ type: "spring", stiffness: 140, damping: 22 }}
          aria-hidden
        />
        {STEPS.map((s, i) => (
          <div key={s.key} className="relative z-10 flex flex-col items-center gap-2">
            <motion.span
              animate={{ scale: i === step ? 1.12 : 1, backgroundColor: i <= step ? "var(--primary)" : "var(--muted)", color: i <= step ? "#fff" : "var(--muted-foreground)" }}
              className="grid size-10 place-items-center rounded-full shadow-sm"
            >
              {i < step ? <Check className="size-5" /> : <s.icon className="size-5" />}
            </motion.span>
            <span className={cn("text-xs font-bold sm:text-sm", i <= step ? "text-foreground" : "text-muted-foreground")}>{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PaymentOption({ value, selected, onSelect, icon: Icon, title, desc, children }: { value: PaymentMethod; selected: boolean; onSelect: (v: PaymentMethod) => void; icon: typeof Banknote; title: string; desc: string; children?: ReactNode }) {
  return (
    <motion.div layout animate={{ scale: selected ? 1.01 : 1 }} className={cn("overflow-hidden rounded-2xl border-2 transition-colors", selected ? "border-primary bg-accent/40 shadow-md shadow-primary/10" : "border-border hover:border-primary/40")}>
      <button type="button" role="radio" aria-checked={selected} onClick={() => onSelect(value)} className="flex w-full items-center gap-4 p-4 text-left">
        <span className={cn("grid size-12 shrink-0 place-items-center rounded-xl transition-colors", selected ? "bg-primary text-primary-foreground" : "bg-muted text-foreground/70")}>
          <Icon className="size-6" />
        </span>
        <span className="flex-1">
          <span className="block font-bold">{title}</span>
          <span className="block text-sm text-muted-foreground">{desc}</span>
        </span>
        <span className={cn("grid size-6 place-items-center rounded-full border-2", selected ? "border-primary bg-primary" : "border-border")}>
          <AnimatePresence>{selected && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="size-2 rounded-full bg-white" />}</AnimatePresence>
        </span>
      </button>
      <AnimatePresence initial={false}>
        {selected && children && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="border-t border-border px-4 pb-4 pt-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function CheckoutFlow() {
  const router = useRouter();
  const user = useAppSelector((s) => s.auth.user);
  const { data: cart, isLoading, refetch: refetchCart } = useCart();
  const { data: savedAddress, isLoading: addrLoading } = useAddress();
  const saveAddress = useUpdateAddress();
  const checkout = useCheckout();
  const [step, setStep] = useState(0);
  const [address, setAddress] = useState<(Address & { phone: string }) | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("COD");
  const [upiId, setUpiId] = useState("");
  const [card, setCard] = useState({ number: "", name: "", expiry: "", cvv: "" });

  const form = useForm<AddressValues>({
    resolver: zodResolver(addressSchema),
    values: savedAddress
      ? { line1: savedAddress.line1, line2: savedAddress.line2 ?? "", city: savedAddress.city, state: savedAddress.state, pincode: savedAddress.pincode, phone: user?.phone ?? "" }
      : undefined,
    defaultValues: { line1: "", line2: "", city: "", state: "", pincode: "", phone: user?.phone ?? "" },
  });

  if (isLoading || addrLoading) return <Skeleton className="h-[480px] rounded-3xl" />;
  if (!cart || cart.items.length === 0)
    return <EmptyState icon={ShoppingBag} title="Nothing to check out" description="Your cart is empty — add some groceries first." action={{ label: "Go shopping", href: "/shop" }} />;

  const submitAddress = form.handleSubmit((v) => {
    const a: Address = { line1: v.line1, line2: v.line2 || null, city: v.city, state: v.state, pincode: v.pincode, country: "India" };
    setAddress({ ...a, phone: v.phone });
    saveAddress.mutate(a); // remember for next time (best effort)
    setStep(1);
  });

  const paymentValid =
    method === "COD" ||
    (method === "UPI" && /^[\w.-]{2,}@[a-z]{2,}$/i.test(upiId)) ||
    (method === "CARD" && /^\d{15,16}$/.test(card.number.replace(/\s/g, "")) && card.name.trim().length > 1 && /^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry) && /^\d{3,4}$/.test(card.cvv));

  const placeOrder = () => {
    if (!address) return setStep(0);
    const { phone, ...addr } = address;
    checkout.mutate(
      {
        address: addr,
        phone,
        paymentMethod: method,
        expectedTotal: cart.total,
        ...(method === "UPI" ? { upiId } : {}),
        ...(method === "CARD" ? { card: { ...card, number: card.number.replace(/\s/g, "") } } : {}),
      },
      {
        onSuccess: (order) => router.replace(`/orders/${order.id}?placed=1`),
        onError: (e) => {
          toast.error(e instanceof ApiError ? e.message : "Couldn't place the order");
          // Stock or prices changed: refresh the cart so the review step shows the real total.
          if (e instanceof ApiError && e.status === 409) refetchCart();
        },
      },
    );
  };

  const slide = { initial: { opacity: 0, x: 40 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -40 }, transition: { duration: 0.3 } };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
      <div className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-8">
        <Stepper step={step} />
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.form key="addr" {...slide} onSubmit={submitAddress} className="grid gap-4 sm:grid-cols-2" noValidate>
              <h2 className="text-xl font-extrabold sm:col-span-2">Delivery address</h2>
              <Field label="House / Flat, Street" htmlFor="line1" error={form.formState.errors.line1?.message} className="sm:col-span-2">
                <TextInput id="line1" autoComplete="address-line1" invalid={!!form.formState.errors.line1} {...form.register("line1")} />
              </Field>
              <Field label="Area / Landmark (optional)" htmlFor="line2" className="sm:col-span-2">
                <TextInput id="line2" autoComplete="address-line2" {...form.register("line2")} />
              </Field>
              <Field label="City" htmlFor="city" error={form.formState.errors.city?.message}>
                <TextInput id="city" autoComplete="address-level2" invalid={!!form.formState.errors.city} {...form.register("city")} />
              </Field>
              <Field label="State" htmlFor="state" error={form.formState.errors.state?.message}>
                <TextInput id="state" autoComplete="address-level1" invalid={!!form.formState.errors.state} {...form.register("state")} />
              </Field>
              <Field label="Pincode" htmlFor="pincode" error={form.formState.errors.pincode?.message}>
                <TextInput id="pincode" inputMode="numeric" autoComplete="postal-code" invalid={!!form.formState.errors.pincode} {...form.register("pincode")} />
              </Field>
              <Field label="Mobile number" htmlFor="phone" error={form.formState.errors.phone?.message}>
                <TextInput id="phone" type="tel" inputMode="numeric" autoComplete="tel-national" invalid={!!form.formState.errors.phone} {...form.register("phone")} />
              </Field>
              <div className="flex justify-end sm:col-span-2">
                <Button type="submit" size="xl" className="h-12 w-full px-8 text-base sm:w-auto">
                  Continue to payment <ArrowRight />
                </Button>
              </div>
            </motion.form>
          )}

          {step === 1 && (
            <motion.div key="pay" {...slide} className="space-y-3" role="radiogroup" aria-label="Payment method">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold">Payment method</h2>
                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800">Demo payment</span>
              </div>
              <PaymentOption value="COD" selected={method === "COD"} onSelect={setMethod} icon={Banknote} title="Cash on delivery" desc="Pay with cash or UPI when your order arrives" />
              <PaymentOption value="UPI" selected={method === "UPI"} onSelect={setMethod} icon={Smartphone} title="UPI" desc="Google Pay, PhonePe, Paytm and more">
                <Field label="UPI ID" htmlFor="upi" hint="e.g. name@okaxis">
                  <TextInput id="upi" value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="yourname@upi" />
                </Field>
              </PaymentOption>
              <PaymentOption value="CARD" selected={method === "CARD"} onSelect={setMethod} icon={CreditCard} title="Credit / Debit card" desc="Visa, Mastercard, RuPay">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Card number" htmlFor="cc" className="col-span-2">
                    <TextInput
                      id="cc"
                      inputMode="numeric"
                      autoComplete="cc-number"
                      value={card.number}
                      onChange={(e) => setCard({ ...card, number: e.target.value.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim() })}
                      placeholder="4111 1111 1111 1111"
                    />
                  </Field>
                  <Field label="Name on card" htmlFor="ccname" className="col-span-2">
                    <TextInput id="ccname" autoComplete="cc-name" value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} />
                  </Field>
                  <Field label="Expiry (MM/YY)" htmlFor="exp">
                    <TextInput
                      id="exp"
                      inputMode="numeric"
                      autoComplete="cc-exp"
                      value={card.expiry}
                      onChange={(e) => {
                        const d = e.target.value.replace(/\D/g, "").slice(0, 4);
                        setCard({ ...card, expiry: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d });
                      }}
                      placeholder="08/29"
                    />
                  </Field>
                  <Field label="CVV" htmlFor="cvv">
                    <TextInput id="cvv" type="password" inputMode="numeric" autoComplete="cc-csc" value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder="•••" />
                  </Field>
                  <p className="col-span-2 text-xs text-muted-foreground">Demo only — card details are never stored. Use any test number.</p>
                </div>
              </PaymentOption>
              <div className="flex flex-col-reverse gap-3 pt-3 sm:flex-row sm:justify-between">
                <Button variant="ghost" size="xl" onClick={() => setStep(0)}>
                  <ArrowLeft /> Back
                </Button>
                <Button size="xl" className="h-12 px-8 text-base" disabled={!paymentValid} onClick={() => setStep(2)}>
                  Review order <ArrowRight />
                </Button>
              </div>
            </motion.div>
          )}

          {step === 2 && address && (
            <motion.div key="review" {...slide} className="space-y-5">
              <h2 className="text-xl font-extrabold">Review your order</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-muted/60 p-4 text-sm">
                  <p className="mb-1 flex items-center gap-2 font-bold"><MapPin className="size-4 text-primary" /> Deliver to</p>
                  <p>{address.line1}{address.line2 ? `, ${address.line2}` : ""}</p>
                  <p>{address.city}, {address.state} {address.pincode}</p>
                  <p className="text-muted-foreground">{address.phone}</p>
                  <button type="button" onClick={() => setStep(0)} className="mt-2 text-xs font-bold text-primary">Change</button>
                </div>
                <div className="rounded-2xl bg-muted/60 p-4 text-sm">
                  <p className="mb-1 flex items-center gap-2 font-bold"><CreditCard className="size-4 text-primary" /> Payment</p>
                  <p>{method === "COD" ? "Cash on delivery" : method === "UPI" ? `UPI · ${upiId}` : `Card ending ${card.number.replace(/\s/g, "").slice(-4)}`}</p>
                  <button type="button" onClick={() => setStep(1)} className="mt-2 text-xs font-bold text-primary">Change</button>
                </div>
              </div>
              <ul className="divide-y divide-border rounded-2xl border border-border">
                {cart.items.map((it) => (
                  <li key={it.productId} className="flex items-center gap-3 p-3">
                    <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
                      <Image src={it.imageUrl} alt="" fill sizes="48px" className="object-cover" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{it.name}</span>
                      <span className="text-xs text-muted-foreground">{it.quantity} × {formatINR(it.price)}</span>
                    </span>
                    <span className="text-sm font-bold tabular-nums">{formatINR(it.lineTotal)}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                <Button variant="ghost" size="xl" onClick={() => setStep(1)}>
                  <ArrowLeft /> Back
                </Button>
                <Button size="xl" className="h-12 px-8 text-base shadow-lg shadow-primary/30" onClick={placeOrder} disabled={checkout.isPending}>
                  {checkout.isPending ? <Loader2 className="animate-spin" /> : <ShieldCheck />} Place order · {formatINR(cart.total)}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <aside className="rounded-3xl border border-border bg-card p-6 shadow-sm lg:sticky lg:top-24">
        <h2 className="mb-4 text-lg font-extrabold">Order summary</h2>
        <CartSummary cart={cart} />
      </aside>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="mb-6 text-2xl font-extrabold tracking-tight sm:text-3xl">Checkout</h1>
      <RequireAuth>
        <CheckoutFlow />
      </RequireAuth>
    </div>
  );
}
