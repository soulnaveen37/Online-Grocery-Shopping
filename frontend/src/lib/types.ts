// Mirrors the backend REST API (DTOs in backend/src/main/java/com/freshcart).

export type Role = "USER" | "ADMIN";
export type Provider = "LOCAL" | "GOOGLE" | "GITHUB";

export type User = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  avatarUrl: string | null;
  provider: Provider;
};

export type Address = {
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  country: string;
};

export type Category = { id: number; name: string; slug: string; icon: string; productCount: number };

export type Product = {
  id: number;
  name: string;
  slug: string;
  description: string;
  price: number;
  mrp: number;
  unit: string;
  stock: number;
  imageUrl: string;
  category: { id: number; name: string; slug: string };
  active: boolean;
  featured: boolean;
  /** Optimistic-lock version (sent back on admin edits). */
  version: number;
};

export type ProductDetail = Product & { related?: Product[] };

export type Page<T> = { content: T[]; page: number; size: number; totalElements: number; totalPages: number };

export type CartItem = {
  productId: number;
  name: string;
  slug: string;
  imageUrl: string;
  unit: string;
  price: number;
  quantity: number;
  lineTotal: number;
  stock: number;
};

export type Cart = { items: CartItem[]; itemCount: number; subtotal: number; deliveryFee: number; total: number };

export type OrderStatus = "PLACED" | "PACKED" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";
export type PaymentMethod = "COD" | "UPI" | "CARD";

export type OrderItem = {
  productId: number;
  name: string;
  imageUrl: string;
  unit: string;
  price: number;
  quantity: number;
  lineTotal: number;
};

export type Order = {
  id: number;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentRef: string | null;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  address: Address;
  phone: string;
  createdAt: string;
  updatedAt: string;
  statusHistory: { status: OrderStatus; at: string }[];
};

export type OrderSummary = {
  id: number;
  orderNumber: string;
  status: OrderStatus;
  total: number;
  itemCount: number;
  createdAt: string;
  previewImages: string[];
};

export type AdminOrderSummary = OrderSummary & { customerName: string; customerEmail: string };

export type Message = {
  id: number;
  name: string;
  email: string;
  subject: string;
  body: string;
  read: boolean;
  createdAt: string;
};

export type AdminStats = {
  revenue: number;
  orders: number;
  customers: number;
  products: number;
  lowStock: number;
  ordersByStatus: Record<OrderStatus, number>;
  revenueLast7Days: { date: string; revenue: number }[];
  recentOrders: OrderSummary[];
};

export type CheckoutInput = {
  address: Address;
  phone: string;
  paymentMethod: PaymentMethod;
  upiId?: string;
  card?: { number: string; name: string; expiry: string; cvv: string };
  /** Total shown on the review step; the server refuses the order if prices changed. */
  expectedTotal?: number;
};

export type ProductInput = {
  name: string;
  description: string;
  price: number;
  mrp: number;
  unit: string;
  stock: number;
  imageUrl: string;
  categoryId: number;
  active: boolean;
  featured: boolean;
  version?: number;
};

export type ProductSort = "relevance" | "price_asc" | "price_desc" | "newest";

export type AdminUser = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  provider: Provider;
  avatarUrl: string | null;
  orderCount: number;
  createdAt: string;
};
