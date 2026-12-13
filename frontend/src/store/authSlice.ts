import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { User } from "@/lib/types";

type AuthState = { user: User | null; status: "unknown" | "authenticated" | "anonymous" | "error" };

const initialState: AuthState = { user: null, status: "unknown" };

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser: (_s, a: PayloadAction<User>): AuthState => ({ user: a.payload, status: "authenticated" }),
    clearUser: (): AuthState => ({ user: null, status: "anonymous" }),
    /** The session check itself failed (network / 5xx) — show a retry instead of spinning forever. */
    setAuthError: (): AuthState => ({ user: null, status: "error" }),
  },
});

export const { setUser, clearUser, setAuthError } = authSlice.actions;
export const authReducer = authSlice.reducer;
