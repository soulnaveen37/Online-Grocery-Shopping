import Link from "next/link";
import { Clock, ShieldCheck, Truck } from "lucide-react";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="no-print mt-20 border-t border-border bg-secondary/40 pb-24 md:pb-0">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm text-muted-foreground">
            Farm-fresh produce and daily essentials, delivered in under 30 minutes across your city.
          </p>
          <div className="mt-6 flex flex-wrap gap-4 text-xs font-medium text-muted-foreground">
            <span className="flex items-center gap-1.5"><Truck className="size-4 text-primary" /> Free delivery ₹499+</span>
            <span className="flex items-center gap-1.5"><Clock className="size-4 text-primary" /> 7am – 11pm</span>
            <span className="flex items-center gap-1.5"><ShieldCheck className="size-4 text-primary" /> Secure checkout</span>
          </div>
        </div>
        {[
          { title: "Shop", links: [["All products", "/shop"], ["Today's offers", "/shop?featured=true"], ["Fruits", "/shop?category=fruits"], ["Vegetables", "/shop?category=vegetables"]] },
          { title: "Account", links: [["My orders", "/orders"], ["Profile", "/account"], ["Sign in", "/login"], ["Create account", "/register"]] },
          { title: "Help", links: [["Contact us", "/contact"], ["Delivery info", "/contact"], ["Returns", "/contact"]] },
        ].map((col) => (
          <div key={col.title}>
            <h3 className="text-sm font-bold">{col.title}</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
              {col.links.map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="transition-colors hover:text-primary">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border py-5 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} FreshCart · A portfolio project by Naveen M · Demo payments only
      </div>
    </footer>
  );
}
