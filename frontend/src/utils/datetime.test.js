import { describe, it, expect } from "vitest";
import { fromDateTimeLocal, toDateTimeLocal } from "./datetime";

describe("datetime-local helpers", () => {
  it("formats an ISO time for a datetime-local input", () => {
    expect(toDateTimeLocal("2099-08-14T14:30:00Z")).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });

  it("round-trips back to the same instant", () => {
    const iso = "2099-08-14T14:30:00.000Z";

    expect(fromDateTimeLocal(toDateTimeLocal(iso))).toBe(iso);
  });

  it("treats the typed value as the viewer's local time", () => {
    expect(fromDateTimeLocal("2099-01-01T10:30")).toBe(new Date("2099-01-01T10:30").toISOString());
  });

  it("returns an empty string for empty input", () => {
    expect(fromDateTimeLocal("")).toBe("");
    expect(toDateTimeLocal("")).toBe("");
  });
});
