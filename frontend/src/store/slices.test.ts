import { describe, expect, it } from "vitest";
import { uiReducer, openCart, closeCart, toggleCart, setMobileNav, bumpCart } from "./uiSlice";
import { authReducer, setUser, clearUser, setAuthError } from "./authSlice";
import type { User } from "@/lib/types";

const user: User = { id: 1, name: "Asha", email: "a@x.in", phone: null, role: "USER", avatarUrl: null, provider: "LOCAL" };

describe("uiSlice", () => {
  it("opens, closes and toggles the cart", () => {
    let s = uiReducer(undefined, { type: "init" });
    expect(s.cartOpen).toBe(false);
    s = uiReducer(s, openCart());
    expect(s.cartOpen).toBe(true);
    s = uiReducer(s, toggleCart());
    expect(s.cartOpen).toBe(false);
    s = uiReducer(uiReducer(s, openCart()), closeCart());
    expect(s.cartOpen).toBe(false);
  });

  it("opening the cart closes the mobile nav", () => {
    let s = uiReducer(undefined, setMobileNav(true));
    expect(s.mobileNavOpen).toBe(true);
    s = uiReducer(s, openCart());
    expect(s.mobileNavOpen).toBe(false);
  });

  it("bumpCart increments a counter used to trigger the cart-icon animation", () => {
    const s = uiReducer(uiReducer(undefined, bumpCart()), bumpCart());
    expect(s.cartBump).toBe(2);
  });
});

describe("authSlice", () => {
  it("starts unknown, then holds the user, then clears", () => {
    let s = authReducer(undefined, { type: "init" });
    expect(s.status).toBe("unknown");
    s = authReducer(s, setUser(user));
    expect(s).toEqual({ user, status: "authenticated" });
    s = authReducer(s, clearUser());
    expect(s).toEqual({ user: null, status: "anonymous" });
  });

  it("records an error state when the session can't be checked (backend down)", () => {
    const s = authReducer(undefined, setAuthError());
    expect(s).toEqual({ user: null, status: "error" });
  });
});
