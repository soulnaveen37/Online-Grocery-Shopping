import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import MobileNav from "@/components/layout/MobileNav";
import CartSheet from "@/components/cart/CartSheet";
import { FlyToCartLayer } from "@/components/motion/FlyToCart";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="flex-1 pb-20 md:pb-0">{children}</main>
      <Footer />
      <MobileNav />
      <CartSheet />
      <FlyToCartLayer />
    </>
  );
}
