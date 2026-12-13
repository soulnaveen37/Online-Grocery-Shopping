import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

type UiState = { cartOpen: boolean; mobileNavOpen: boolean; cartBump: number };

const initialState: UiState = { cartOpen: false, mobileNavOpen: false, cartBump: 0 };

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    openCart: (s) => {
      s.cartOpen = true;
      s.mobileNavOpen = false;
    },
    closeCart: (s) => {
      s.cartOpen = false;
    },
    toggleCart: (s) => {
      s.cartOpen = !s.cartOpen;
      if (s.cartOpen) s.mobileNavOpen = false;
    },
    setCartOpen: (s, a: PayloadAction<boolean>) => {
      s.cartOpen = a.payload;
    },
    setMobileNav: (s, a: PayloadAction<boolean>) => {
      s.mobileNavOpen = a.payload;
    },
    /** Incremented on every add-to-cart; the cart icon animates when it changes. */
    bumpCart: (s) => {
      s.cartBump += 1;
    },
  },
});

export const { openCart, closeCart, toggleCart, setCartOpen, setMobileNav, bumpCart } = uiSlice.actions;
export const uiReducer = uiSlice.reducer;
