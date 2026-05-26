import { describe, it, expect } from "vitest";
import { formatCurrency } from "@/lib/format";

describe("formatCurrency", () => {
  it("formats USD with dollar sign", () => {
    expect(formatCurrency(1000, "USD")).toBe("$1,000");
  });

  it("formats EUR with euro sign", () => {
    expect(formatCurrency(2500, "EUR")).toBe("€2,500");
  });

  it("formats GBP with pound sign", () => {
    expect(formatCurrency(3000, "GBP")).toBe("£3,000");
  });

  it("formats zero amount", () => {
    expect(formatCurrency(0, "USD")).toBe("$0");
  });

  it("formats large amounts with commas", () => {
    expect(formatCurrency(1000000, "USD")).toBe("$1,000,000");
  });

  it("formats negative amounts", () => {
    const result = formatCurrency(-500, "USD");
    expect(result).toContain("500");
    expect(result).toContain("-");
  });

  it("formats small amounts", () => {
    expect(formatCurrency(1, "USD")).toBe("$1");
  });

  it("does not include decimal places by default", () => {
    expect(formatCurrency(999, "USD")).toBe("$999");
  });

  it("formats JPY", () => {
    expect(formatCurrency(5000, "JPY")).toContain("5,000");
  });

  it("handles fractional input without decimals in output", () => {
    const result = formatCurrency(1234.56, "USD");
    expect(result).toBe("$1,235");
  });

  it("rounds fractional amounts to nearest integer", () => {
    expect(formatCurrency(99.5, "USD")).toBe("$100");
  });
});
