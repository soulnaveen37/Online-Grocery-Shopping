"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, qs } from "@/lib/api";
import type {
  Address,
  AdminUser,
  Role,
  AdminOrderSummary,
  AdminStats,
  Cart,
  Category,
  CheckoutInput,
  Message,
  Order,
  OrderStatus,
  OrderSummary,
  Page,
  Product,
  ProductDetail,
  ProductInput,
  ProductSort,
  User,
} from "@/lib/types";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/format";

export const keys = {
  me: ["me"] as const,
  providers: ["providers"] as const,
  categories: ["categories"] as const,
  products: (p: object) => ["products", p] as const,
  product: (slug: string) => ["product", slug] as const,
  cart: ["cart"] as const,
  address: ["address"] as const,
  orders: (page: number) => ["orders", page] as const,
  order: (id: number) => ["order", id] as const,
  adminStats: ["admin", "stats"] as const,
  adminProducts: (p: object) => ["admin", "products", p] as const,
  adminOrders: (p: object) => ["admin", "orders", p] as const,
  adminMessages: (page: number) => ["admin", "messages", page] as const,
  adminUsers: (p: object) => ["admin", "users", p] as const,
};

/* ------------------------------ Auth ------------------------------ */

/** Current user, or null when signed out (401 is not an error here). */
export function useMe() {
  return useQuery({
    queryKey: keys.me,
    queryFn: async () => {
      try {
        return await api<User>("/api/auth/me");
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useProviders() {
  return useQuery({
    queryKey: keys.providers,
    queryFn: () => api<("google" | "github")[]>("/api/auth/providers"),
    staleTime: Infinity,
  });
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { email: string; password: string }) => api<User>("/api/auth/login", { json: body }),
    onSuccess: (user) => {
      qc.getQueryCache().clear(); // never show a previous account's cached cart/orders/address
      qc.setQueryData(keys.me, user);
    },
  });
}

export function useRegister() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; email: string; password: string; phone?: string }) =>
      api<User>("/api/auth/register", { json: body }),
    onSuccess: (user) => {
      qc.getQueryCache().clear();
      qc.setQueryData(keys.me, user);
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>("/api/auth/logout", { method: "POST" }),
    onSettled: () => {
      qc.getQueryCache().clear();
      qc.setQueryData(keys.me, null);
    },
  });
}

/* ----------------------------- Catalog ---------------------------- */

export function useCategories() {
  return useQuery({ queryKey: keys.categories, queryFn: () => api<Category[]>("/api/categories"), staleTime: 10 * 60_000 });
}

export type ProductQuery = { q?: string; category?: string; sort?: ProductSort; page?: number; size?: number; featured?: boolean };

export function useProducts(p: ProductQuery) {
  return useQuery({
    queryKey: keys.products(p),
    queryFn: () => api<Page<Product>>(`/api/products${qs(p)}`),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

export function useProduct(slug: string) {
  return useQuery({ queryKey: keys.product(slug), queryFn: () => api<ProductDetail>(`/api/products/${slug}`), staleTime: 60_000 });
}

/* ------------------------------- Cart ----------------------------- */

export function useCart(enabled = true) {
  return useQuery({ queryKey: keys.cart, queryFn: () => api<Cart>("/api/cart"), enabled });
}

function recompute(items: Cart["items"]): Cart {
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const deliveryFee = subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : 40;
  return { items, itemCount: items.reduce((s, i) => s + i.quantity, 0), subtotal, deliveryFee, total: subtotal + deliveryFee };
}

/** Optimistic cart write: apply locally, roll back on error, reconcile with server. */
function useCartMutation<V>(fn: (v: V) => Promise<Cart>, optimistic: (cart: Cart, v: V) => Cart) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    // Cart writes run one at a time (no out-of-order responses) and always re-sync with the server afterwards.
    scope: { id: "cart" },
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: keys.cart });
      const prev = qc.getQueryData<Cart>(keys.cart);
      if (prev) qc.setQueryData(keys.cart, optimistic(prev, v));
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(keys.cart, ctx.prev);
    },
    onSuccess: (cart) => qc.setQueryData(keys.cart, cart),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.cart }),
  });
}

export function useAddToCart() {
  return useCartMutation(
    (v: { product: Product; quantity: number }) =>
      api<Cart>("/api/cart/items", { json: { productId: v.product.id, quantity: v.quantity } }),
    (cart, { product, quantity }) => {
      const existing = cart.items.find((i) => i.productId === product.id);
      const items = existing
        ? cart.items.map((i) =>
            i.productId === product.id ? { ...i, quantity: i.quantity + quantity, lineTotal: (i.quantity + quantity) * i.price } : i,
          )
        : [
            ...cart.items,
            {
              productId: product.id,
              name: product.name,
              slug: product.slug,
              imageUrl: product.imageUrl,
              unit: product.unit,
              price: product.price,
              quantity,
              lineTotal: product.price * quantity,
              stock: product.stock,
            },
          ];
      return recompute(items);
    },
  );
}

export function useUpdateCartItem() {
  return useCartMutation(
    (v: { productId: number; quantity: number }) =>
      api<Cart>(`/api/cart/items/${v.productId}`, { method: "PATCH", json: { quantity: v.quantity } }),
    (cart, { productId, quantity }) =>
      recompute(
        quantity <= 0
          ? cart.items.filter((i) => i.productId !== productId)
          : cart.items.map((i) => (i.productId === productId ? { ...i, quantity, lineTotal: quantity * i.price } : i)),
      ),
  );
}

export function useRemoveCartItem() {
  return useCartMutation(
    (productId: number) => api<Cart>(`/api/cart/items/${productId}`, { method: "DELETE" }),
    (cart, productId) => recompute(cart.items.filter((i) => i.productId !== productId)),
  );
}

/* ------------------------------ Orders ---------------------------- */

export function useCheckout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CheckoutInput) => api<Order>("/api/orders", { json: input }),
    onSuccess: (order) => {
      qc.setQueryData(keys.order(order.id), order);
      qc.invalidateQueries({ queryKey: keys.cart });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useOrders(page: number) {
  return useQuery({
    queryKey: keys.orders(page),
    queryFn: () => api<Page<OrderSummary>>(`/api/orders${qs({ page, size: 10 })}`),
    placeholderData: keepPreviousData,
  });
}

export function useOrder(id: number) {
  return useQuery({ queryKey: keys.order(id), queryFn: () => api<Order>(`/api/orders/${id}`), enabled: Number.isFinite(id) });
}

export function useCancelOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<Order>(`/api/orders/${id}/cancel`, { method: "POST" }),
    onSuccess: (order) => {
      qc.setQueryData(keys.order(order.id), order);
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["product"] });
    },
  });
}

/* ------------------------------ Profile --------------------------- */

export function useAddress(enabled = true) {
  return useQuery({ queryKey: keys.address, queryFn: () => api<Address | null>("/api/users/me/address"), enabled });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; phone: string }) => api<User>("/api/users/me", { method: "PUT", json: body }),
    onSuccess: (user) => qc.setQueryData(keys.me, user),
  });
}

export function useUpdateAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Address) => api<Address>("/api/users/me/address", { method: "PUT", json: body }),
    onSuccess: (a) => qc.setQueryData(keys.address, a),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (body: { currentPassword: string; newPassword: string }) =>
      api<void>("/api/users/me/password", { method: "PUT", json: body }),
  });
}

export function useSendMessage() {
  return useMutation({
    mutationFn: (body: { name: string; email: string; subject: string; body: string }) => api<void>("/api/messages", { json: body }),
  });
}

/* ------------------------------- Admin ---------------------------- */

export function useAdminStats() {
  return useQuery({ queryKey: keys.adminStats, queryFn: () => api<AdminStats>("/api/admin/stats") });
}

export function useAdminProducts(p: { q?: string; category?: string; page: number; size?: number }) {
  return useQuery({
    queryKey: keys.adminProducts(p),
    queryFn: () => api<Page<Product>>(`/api/admin/products${qs({ size: 10, ...p })}`),
    placeholderData: keepPreviousData,
  });
}

export function useSaveProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: ProductInput }) =>
      id ? api<Product>(`/api/admin/products/${id}`, { method: "PUT", json: input }) : api<Product>("/api/admin/products", { json: input }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
    onError: () => qc.invalidateQueries({ queryKey: ["admin", "products"] }),
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<void>(`/api/admin/products/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useAdminOrders(p: { status?: OrderStatus; q?: string; page: number }) {
  return useQuery({
    queryKey: keys.adminOrders(p),
    queryFn: () => api<Page<AdminOrderSummary>>(`/api/admin/orders${qs({ size: 10, ...p })}`),
    placeholderData: keepPreviousData,
  });
}

export function useUpdateOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: OrderStatus }) =>
      api<Order>(`/api/admin/orders/${id}/status`, { method: "PATCH", json: { status } }),
    onSuccess: (order) => {
      qc.setQueryData(keys.order(order.id), order);
      qc.invalidateQueries({ queryKey: ["admin"] });
      if (order.status === "CANCELLED") qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useAdminMessages(page: number) {
  return useQuery({
    queryKey: keys.adminMessages(page),
    queryFn: () => api<Page<Message>>(`/api/admin/messages${qs({ page, size: 10 })}`),
    placeholderData: keepPreviousData,
  });
}

export function useMarkMessageRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<Message>(`/api/admin/messages/${id}/read`, { method: "PATCH" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "messages"] }),
  });
}

export function useAdminUsers(p: { q?: string; role?: Role; page: number }) {
  return useQuery({
    queryKey: keys.adminUsers(p),
    queryFn: () => api<Page<AdminUser>>(`/api/admin/users${qs({ size: 10, ...p })}`),
    placeholderData: keepPreviousData,
  });
}

export function useChangeUserRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, role }: { id: number; role: Role }) => api<AdminUser>(`/api/admin/users/${id}/role`, { method: "PATCH", json: { role } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "users"] }),
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; email: string; password: string; role: Role }) => api<AdminUser>("/api/admin/users", { json: body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
      qc.invalidateQueries({ queryKey: keys.adminStats });
    },
  });
}
