import { describe, expect, it } from "vitest";
import { discountPercent, formatINR, nextStatuses } from "./format";
import { qs, readCookie } from "./api";

describe("formatINR", () => {
  it("formats whole rupees without decimals", () => {
    expect(formatINR(1234)).toBe("₹1,234");
  });
  it("keeps two decimals for paise", () => {
    expect(formatINR(49.5)).toBe("₹49.50");
  });
  it("uses Indian digit grouping", () => {
    expect(formatINR(1234567)).toBe("₹12,34,567");
  });
});

describe("discountPercent", () => {
  it("rounds the percentage off MRP", () => {
    expect(discountPercent(80, 100)).toBe(20);
    expect(discountPercent(66, 99)).toBe(33);
  });
  it("is 0 without a discount", () => {
    expect(discountPercent(100, 100)).toBe(0);
    expect(discountPercent(100, 0)).toBe(0);
  });
});

describe("nextStatuses", () => {
  it("mirrors the backend transition rules", () => {
    expect(nextStatuses("PLACED")).toEqual(["PACKED", "CANCELLED"]);
    expect(nextStatuses("PACKED")).toEqual(["OUT_FOR_DELIVERY", "CANCELLED"]);
    expect(nextStatuses("OUT_FOR_DELIVERY")).toEqual(["DELIVERED"]);
    expect(nextStatuses("DELIVERED")).toEqual([]);
    expect(nextStatuses("CANCELLED")).toEqual([]);
  });
});

describe("api helpers", () => {
  it("reads a cookie value", () => {
    expect(readCookie("XSRF-TOKEN", "a=1; XSRF-TOKEN=abc%3D; b=2")).toBe("abc=");
    expect(readCookie("missing", "a=1")).toBeNull();
  });
  it("builds a query string skipping empty values", () => {
    expect(qs({ q: "milk", category: "", page: 0, featured: undefined })).toBe("?q=milk&page=0");
    expect(qs({})).toBe("");
  });
});
