import { describe, it, expect } from "vitest";
import { formatBookedAt, formatEventDate, formatPrice } from "./format";

describe("formatPrice", () => {
  it("formats whole rupee amounts without decimals", () => {
    expect(formatPrice(2400)).toBe("₹2,400");
    expect(formatPrice("100.00")).toBe("₹100");
  });

  it("keeps two decimals when there are paise", () => {
    expect(formatPrice("750.50")).toBe("₹750.50");
  });

  it("uses Indian digit grouping", () => {
    expect(formatPrice(120000)).toBe("₹1,20,000");
  });

  it("handles zero", () => {
    expect(formatPrice(0)).toBe("₹0");
  });
});

describe("formatEventDate", () => {
  it("shows weekday, day, month and a 12-hour time", () => {
    const text = formatEventDate("2026-08-14T12:00:00Z");

    expect(text).toMatch(/Aug/);
    expect(text).toMatch(/14/);
    expect(text).toMatch(/\d{1,2}:\d{2}\s?(am|pm)/i);
  });
});

describe("formatBookedAt", () => {
  it("includes the year so old bookings are unambiguous", () => {
    const text = formatBookedAt("2026-12-12T10:00:00Z");

    expect(text).toMatch(/2026/);
    expect(text).toMatch(/Dec/);
    expect(text).toMatch(/\d{1,2}:\d{2}\s?(am|pm)/i);
  });
});
