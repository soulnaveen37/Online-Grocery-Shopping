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
  it("blocks control-character and scheme tricks that browsers normalise into another origin", () => {
    expect(safeNext("/\t/evil.com")).toBe("/");
    expect(safeNext("/\n/evil.com")).toBe("/");
    expect(safeNext("/\r/evil.com")).toBe("/");
    expect(safeNext("/%09/evil.com")).toBe("/%09/evil.com"); // stays a harmless same-origin path
    expect(safeNext("javascript:alert(1)")).toBe("/");
    expect(safeNext("/\u0000x")).toBe("/");
  });
  it("keeps query and hash of safe paths", () => {
    expect(safeNext("/orders/12?placed=1#top")).toBe("/orders/12?placed=1#top");
  });
});
