"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ChevronLeft, ChevronRight, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, TextInput } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminProducts, useCategories, useDeleteProduct, useSaveProduct } from "@/hooks/queries";
import { formatINR } from "@/lib/format";
import { ApiError } from "@/lib/api";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";

const schema = z
  .object({
    name: z.string().trim().min(2, "Enter a name").max(120),
    description: z.string().trim().min(10, "At least 10 characters").max(2000),
    price: z.coerce.number<number>().positive("Must be > 0"),
    mrp: z.coerce.number<number>().positive("Must be > 0"),
    unit: z.string().trim().min(1, "e.g. 1 kg"),
    stock: z.coerce.number<number>().int("Whole number").min(0, "Can't be negative"),
    imageUrl: z.url("Enter an image URL").regex(/^https:\/\/images\.unsplash\.com\//, "Use an https://images.unsplash.com/ link"),
    categoryId: z.coerce.number<number>().int().positive("Pick a category"),
    active: z.boolean(),
    featured: z.boolean(),
  })
  .refine((v) => v.mrp >= v.price, { path: ["mrp"], message: "MRP must be ≥ price" });
type Values = z.infer<typeof schema>;

function ProductDialog({ product, open, onOpenChange }: { product: Product | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data: categories } = useCategories();
  const save = useSaveProduct();
  const f = useForm<Values>({
    resolver: zodResolver(schema),
    values: product
      ? { name: product.name, description: product.description, price: product.price, mrp: product.mrp, unit: product.unit, stock: product.stock, imageUrl: product.imageUrl, categoryId: product.category.id, active: product.active, featured: product.featured }
      : { name: "", description: "", price: 0, mrp: 0, unit: "", stock: 0, imageUrl: "", categoryId: 0, active: true, featured: false },
  });
  const err = f.formState.errors;

  const submit = f.handleSubmit((v) =>
    save.mutate(
      { id: product?.id, input: { ...v, version: product?.version } },
      {
        onSuccess: () => {
          toast.success(product ? "Product updated" : "Product created");
          onOpenChange(false);
        },
        onError: (e) => {
          if (e instanceof ApiError && Object.keys(e.fieldErrors).length) Object.entries(e.fieldErrors).forEach(([k, m]) => f.setError(k as keyof Values, { message: m }));
          else if (e instanceof ApiError && e.status === 409) {
            toast.error(e.message);
            onOpenChange(false); // list refetches with the latest stock; reopen to edit fresh values
          } else toast.error(e instanceof ApiError ? e.message : "Save failed");
        },
      },
    ),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{product ? "Edit product" : "New product"}</DialogTitle>
          <DialogDescription>Prices in ₹. Paste an image URL from images.unsplash.com.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate id="product-form">
          <Field label="Name" htmlFor="pname" error={err.name?.message} className="sm:col-span-2">
            <TextInput id="pname" invalid={!!err.name} {...f.register("name")} />
          </Field>
          <Field label="Description" htmlFor="pdesc" error={err.description?.message} className="sm:col-span-2">
            <textarea id="pdesc" rows={3} className="w-full rounded-xl border border-input px-4 py-3 text-[15px] outline-none focus:border-primary focus:ring-4 focus:ring-primary/15" {...f.register("description")} />
          </Field>
          <Field label="Price (₹)" htmlFor="pprice" error={err.price?.message}>
            <TextInput id="pprice" type="number" step="0.01" invalid={!!err.price} {...f.register("price")} />
          </Field>
          <Field label="MRP (₹)" htmlFor="pmrp" error={err.mrp?.message}>
            <TextInput id="pmrp" type="number" step="0.01" invalid={!!err.mrp} {...f.register("mrp")} />
          </Field>
          <Field label="Unit" htmlFor="punit" error={err.unit?.message}>
            <TextInput id="punit" placeholder="1 kg" invalid={!!err.unit} {...f.register("unit")} />
          </Field>
          <Field label="Stock" htmlFor="pstock" error={err.stock?.message}>
            <TextInput id="pstock" type="number" invalid={!!err.stock} {...f.register("stock")} />
          </Field>
          <Field label="Category" htmlFor="pcat" error={err.categoryId?.message}>
            <Controller
              control={f.control}
              name="categoryId"
              render={({ field }) => (
                <Select value={field.value ? String(field.value) : ""} onValueChange={(v) => field.onChange(Number(v))}>
                  <SelectTrigger id="pcat" className="h-12 w-full rounded-xl data-[size=default]:h-12">
                    <SelectValue placeholder="Choose…" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          <Field label="Image URL" htmlFor="pimg" error={err.imageUrl?.message}>
            <TextInput id="pimg" invalid={!!err.imageUrl} {...f.register("imageUrl")} />
          </Field>
          <div className="flex gap-6 sm:col-span-2">
            {(["active", "featured"] as const).map((k) => (
              <label key={k} className="flex items-center gap-2 text-sm font-semibold capitalize">
                <Controller control={f.control} name={k} render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} />} />
                {k}
              </label>
            ))}
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" size="xl" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="product-form" size="xl" disabled={save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" />} {product ? "Save changes" : "Create product"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminProducts() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const { data, isLoading } = useAdminProducts({ q: q || undefined, page });
  const del = useDeleteProduct();
  const [editing, setEditing] = useState<Product | null>(null);
  const [open, setOpen] = useState(false);

  const openNew = () => {
    setEditing(null);
    setOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Products</h1>
          <p className="text-sm text-muted-foreground">{data ? `${data.totalElements} products` : "Loading…"}</p>
        </div>
        <Button size="xl" onClick={openNew}>
          <Plus /> New product
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
          placeholder="Search products"
          aria-label="Search products"
          className="h-11 w-full rounded-xl border border-input bg-background pl-10 pr-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15"
        />
      </div>

      {isLoading ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          {/* Desktop table */}
          <table className="hidden w-full text-sm md:table">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {data?.content.map((p, i) => (
                  <motion.tr key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="border-t border-border hover:bg-muted/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-muted"><Image src={p.imageUrl} alt="" fill sizes="44px" className="object-cover" /></span>
                        <div>
                          <p className="font-semibold">{p.name}</p>
                          <p className="text-xs text-muted-foreground">{p.unit}{p.featured ? " · ★ Featured" : ""}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{p.category.name}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(p.price)}</td>
                    <td className={cn("px-4 py-3 text-right tabular-nums", p.stock <= 5 && "font-bold text-destructive")}>{p.stock}</td>
                    <td className="px-4 py-3">
                      <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", p.active ? "bg-green-50 text-green-700" : "bg-zinc-100 text-zinc-500")}>{p.active ? "Active" : "Hidden"}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon-lg" aria-label={`Edit ${p.name}`} onClick={() => { setEditing(p); setOpen(true); }}><Pencil /></Button>
                        {p.active && (
                          <Button variant="ghost" size="icon-lg" aria-label={`Hide ${p.name}`} onClick={() => del.mutate(p.id, { onSuccess: () => toast.success(`${p.name} hidden from store`) })}>
                            <Trash2 className="text-destructive" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
          {/* Mobile cards */}
          <ul className="divide-y divide-border md:hidden">
            {data?.content.map((p) => (
              <li key={p.id} className="flex items-center gap-3 p-3">
                <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-muted"><Image src={p.imageUrl} alt="" fill sizes="56px" className="object-cover" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{formatINR(p.price)} · Stock {p.stock} · {p.active ? "Active" : "Hidden"}</p>
                </div>
                <Button variant="ghost" size="icon-xl" aria-label={`Edit ${p.name}`} onClick={() => { setEditing(p); setOpen(true); }}><Pencil /></Button>
              </li>
            ))}
          </ul>
          {data?.content.length === 0 && <p className="p-10 text-center text-sm text-muted-foreground">No products match.</p>}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" size="icon-xl" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft /></Button>
          <span className="text-sm font-semibold">Page {page + 1} of {data.totalPages}</span>
          <Button variant="outline" size="icon-xl" disabled={page >= data.totalPages - 1} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight /></Button>
        </div>
      )}

      <ProductDialog product={editing} open={open} onOpenChange={setOpen} />
    </div>
  );
}
