"use client";

import { AnimatePresence, motion } from "motion/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Clock, Loader2, Mail, MapPin, Phone, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Field, TextInput } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { AnimatedCheck } from "@/components/motion/Celebrate";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { useSendMessage } from "@/hooks/queries";
import { useAppSelector } from "@/store";
import { ApiError } from "@/lib/api";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name"),
  email: z.email("Enter a valid email"),
  subject: z.string().trim().min(3, "Add a subject").max(120),
  body: z.string().trim().min(10, "Tell us a little more (10+ characters)").max(2000),
});
type Values = z.infer<typeof schema>;

export default function ContactPage() {
  const user = useAppSelector((s) => s.auth.user);
  const send = useSendMessage();
  const [sent, setSent] = useState(false);
  const f = useForm<Values>({ resolver: zodResolver(schema), values: { name: user?.name ?? "", email: user?.email ?? "", subject: "", body: "" } });

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-12">
      <Reveal className="max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">We&apos;re here to help</h1>
        <p className="mt-2 text-muted-foreground">Questions about an order, a product or delivery? Send us a message and we&apos;ll reply within a few hours.</p>
      </Reveal>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.3fr]">
        <Stagger className="grid content-start gap-4">
          {[
            { icon: Phone, title: "Call us", text: "1800-123-4567 (toll free)" },
            { icon: Mail, title: "Email", text: "support@freshcart.example" },
            { icon: Clock, title: "Hours", text: "Every day, 7am – 11pm" },
            { icon: MapPin, title: "Office", text: "Chennai, Tamil Nadu" },
          ].map((c) => (
            <StaggerItem key={c.title}>
              <motion.div whileHover={{ x: 4 }} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
                <span className="grid size-12 place-items-center rounded-xl bg-accent text-primary"><c.icon className="size-5" /></span>
                <div>
                  <p className="font-bold">{c.title}</p>
                  <p className="text-sm text-muted-foreground">{c.text}</p>
                </div>
              </motion.div>
            </StaggerItem>
          ))}
        </Stagger>

        <Reveal delay={0.1} className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-8">
          <AnimatePresence mode="wait">
            {sent ? (
              <motion.div key="ok" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center py-10 text-center">
                <div className="text-primary"><AnimatedCheck /></div>
                <h2 className="mt-4 text-xl font-extrabold">Message sent!</h2>
                <p className="mt-1 text-muted-foreground">Thanks for reaching out — we&apos;ll get back to you soon.</p>
                <Button size="xl" variant="outline" className="mt-6" onClick={() => { setSent(false); f.reset(); }}>
                  Send another
                </Button>
              </motion.div>
            ) : (
              <motion.form
                key="form"
                exit={{ opacity: 0, y: -10 }}
                onSubmit={f.handleSubmit((v) =>
                  send.mutate(v, { onSuccess: () => setSent(true), onError: (e) => toast.error(e instanceof ApiError ? e.message : "Couldn't send message") }),
                )}
                className="grid gap-4 sm:grid-cols-2"
                noValidate
              >
                <Field label="Name" htmlFor="cname" error={f.formState.errors.name?.message}>
                  <TextInput id="cname" invalid={!!f.formState.errors.name} {...f.register("name")} />
                </Field>
                <Field label="Email" htmlFor="cemail" error={f.formState.errors.email?.message}>
                  <TextInput id="cemail" type="email" invalid={!!f.formState.errors.email} {...f.register("email")} />
                </Field>
                <Field label="Subject" htmlFor="csub" error={f.formState.errors.subject?.message} className="sm:col-span-2">
                  <TextInput id="csub" invalid={!!f.formState.errors.subject} {...f.register("subject")} />
                </Field>
                <Field label="Message" htmlFor="cbody" error={f.formState.errors.body?.message} className="sm:col-span-2">
                  <textarea
                    id="cbody"
                    rows={5}
                    aria-invalid={!!f.formState.errors.body || undefined}
                    className="w-full rounded-xl border border-input bg-background px-4 py-3 text-[15px] outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15 aria-invalid:border-destructive"
                    {...f.register("body")}
                  />
                </Field>
                <div className="sm:col-span-2">
                  <Button type="submit" size="xl" className="h-12 w-full px-8 text-base sm:w-auto" disabled={send.isPending}>
                    {send.isPending ? <Loader2 className="animate-spin" /> : <Send />} Send message
                  </Button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </Reveal>
      </div>
    </div>
  );
}
