import { describe, it, expect } from "vitest";
import { CATEGORIES, availability, categoryInfo } from "./events";

const NOW = new Date("2026-12-12T10:00:00Z").getTime();
const base = {
  date_time: "2026-12-20T10:00:00Z",
  seats_available: 50,
  has_started: false,
};

describe("availability", () => {
  it("is open with plenty of seats", () => {
    expect(availability(base, NOW)).toMatchObject({ state: "open", canBook: true, label: "50 seats left" });
  });

  it("warns when only a few seats remain", () => {
    expect(availability({ ...base, seats_available: 3 }, NOW)).toMatchObject({
      state: "low",
      canBook: true,
      label: "Only 3 left",
    });
  });

  it("uses the singular for the last seat", () => {
    expect(availability({ ...base, seats_available: 1 }, NOW).label).toBe("Only 1 left");
  });

  it("is sold out at zero seats", () => {
    expect(availability({ ...base, seats_available: 0 }, NOW)).toMatchObject({
      state: "soldout",
      canBook: false,
      label: "Sold out",
    });
  });

  it("is started when the server says so", () => {
    expect(availability({ ...base, has_started: true }, NOW)).toMatchObject({ state: "started", canBook: false });
  });

  it("is started when the start time passed since the page loaded", () => {
    expect(availability({ ...base, date_time: "2026-12-12T09:59:00Z" }, NOW)).toMatchObject({
      state: "started",
      canBook: false,
    });
  });

  it("treats a started sold-out event as started", () => {
    expect(availability({ ...base, has_started: true, seats_available: 0 }, NOW).state).toBe("started");
  });
});

describe("categories", () => {
  it("lists the four categories in the brief", () => {
    expect(CATEGORIES.map((c) => c.value)).toEqual(["concert", "conference", "sports", "theatre"]);
  });

  it("looks up a label and colour", () => {
    expect(categoryInfo("sports")).toMatchObject({ label: "Sports" });
    expect(categoryInfo("sports").color).toMatch(/^#/);
  });

  it("falls back for unknown categories", () => {
    expect(categoryInfo("mystery")).toMatchObject({ label: "mystery" });
  });
});
