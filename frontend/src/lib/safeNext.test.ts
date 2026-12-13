import { describe, expect, it } from "vitest";
import { safeNext } from "./safeNext";

describe("safeNext", () => {
  it("allows same-site relative paths", () => {
    expect(safeNext("/checkout")).toBe("/checkout");
    expect(safeNext("/shop?category=fruits")).toBe("/shop?category=fruits");
  });
  it("blocks open redirects and loops", () => {
    expect(safeNext("https://evil.com")).toBe("/");
    expect(safeNext("//evil.com")).toBe("/");
    expect(safeNext("/\\evil.com")).toBe("/");
    expect(safeNext("/login")).toBe("/");
    expect(safeNext(null)).toBe("/");
  });
});
