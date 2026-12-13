import { describe, it, expect, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import EventsPage from "./EventsPage";
import { makeEvent } from "../test/fixtures";
import { SESSION_KEY, fakeSession, jsonResponse, renderWithProviders } from "../test/helpers";

const EVENTS = [
  makeEvent({ id: 1, code: "A", name: "Harbour Lights Festival", seats_available: 5 }),
  makeEvent({ id: 2, code: "B", name: "Midnight Jazz Sessions", category: "concert", ticket_price: "900.00", seats_available: 0 }),
];

function setup(handler) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(fakeSession()));
  const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (url, options = {}) => {
    const result = await handler(url, options);
    return result;
  });
  renderWithProviders(<EventsPage />);
  return fetchMock;
}

const listOnly = (events = EVENTS) => async () => jsonResponse(events);
const urls = (fetchMock) => fetchMock.mock.calls.map((c) => c[0]);

describe("EventsPage", () => {
  it("loads and shows the upcoming events", async () => {
    const fetchMock = setup(listOnly());

    expect(screen.getByText(/loading events/i)).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Harbour Lights Festival" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Midnight Jazz Sessions" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /what.s on/i })).toBeInTheDocument();
    expect(screen.getByText("2 upcoming events")).toBeInTheDocument();
    expect(urls(fetchMock)).toEqual(["/api/events"]);
  });

  it("disables Book for the sold-out event only", async () => {
    setup(listOnly());
    await screen.findByRole("heading", { name: "Harbour Lights Festival" });

    expect(screen.getByRole("button", { name: /book harbour lights festival/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /sold out/i })).toBeDisabled();
  });

  it("searches by name using the search endpoint", async () => {
    const fetchMock = setup(listOnly());
    await screen.findByText("2 upcoming events");

    await userEvent.type(screen.getByLabelText(/event name/i), "jazz");
    await userEvent.click(screen.getByRole("button", { name: /^search$/i }));

    await vi.waitFor(() => expect(urls(fetchMock)).toContain("/api/events/search?name=jazz"));
  });

  it("filters by category", async () => {
    const fetchMock = setup(listOnly([EVENTS[0]]));
    await screen.findByText("1 upcoming event");

    await userEvent.click(screen.getByRole("button", { name: "Theatre" }));

    await vi.waitFor(() => expect(urls(fetchMock)).toContain("/api/events/search?category=theatre"));
  });

  it("describes a filtered result as events found", async () => {
    setup(async (url) => jsonResponse(url.includes("search") ? [EVENTS[0]] : EVENTS));
    await screen.findByText("2 upcoming events");

    await userEvent.click(screen.getByRole("button", { name: "Concert" }));

    expect(await screen.findByText("1 event found")).toBeInTheDocument();
  });

  it("explains when there are no events at all", async () => {
    setup(listOnly([]));

    expect(await screen.findByText(/no upcoming events yet/i)).toBeInTheDocument();
  });

  it("offers a way back when a search finds nothing", async () => {
    const fetchMock = setup(async (url) => jsonResponse(url.includes("search") ? [] : EVENTS));
    await screen.findByText("2 upcoming events");

    await userEvent.type(screen.getByLabelText(/event name/i), "zzz");
    await userEvent.click(screen.getByRole("button", { name: /^search$/i }));
    expect(await screen.findByText(/no events match your search/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /show all events/i }));

    expect(await screen.findByText("2 upcoming events")).toBeInTheDocument();
    expect(urls(fetchMock).at(-1)).toBe("/api/events");
    expect(screen.getByLabelText(/event name/i)).toHaveValue("");
  });

  it("shows server validation problems from the search", async () => {
    setup(async (url) =>
      url.includes("search")
        ? jsonResponse({ min_price: ["min_price cannot be greater than max_price."] }, 400)
        : jsonResponse(EVENTS),
    );
    await screen.findByText("2 upcoming events");

    await userEvent.click(screen.getByRole("button", { name: /more filters/i }));
    await userEvent.type(screen.getByLabelText(/min price/i), "900");
    await userEvent.type(screen.getByLabelText(/max price/i), "100");
    await userEvent.click(screen.getByRole("button", { name: /^search$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/cannot be greater/i);
  });

  it("explains a connection problem and lets the user retry", async () => {
    let calls = 0;
    setup(async () => {
      calls += 1;
      if (calls === 1) throw new TypeError("Failed to fetch");
      return jsonResponse(EVENTS);
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(/could not reach the server/i);
    await userEvent.click(screen.getByRole("button", { name: /try again/i }));

    expect(await screen.findByRole("heading", { name: "Harbour Lights Festival" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("books tickets and refreshes the list afterwards", async () => {
    const fetchMock = setup(async (url, options) => {
      if (options.method === "POST") {
        return jsonResponse({ id: 77, tickets: 1, total_price: "2400.00", status: "confirmed" }, 201);
      }
      return jsonResponse(EVENTS);
    });
    await screen.findByRole("heading", { name: "Harbour Lights Festival" });

    await userEvent.click(screen.getByRole("button", { name: /book harbour lights festival/i }));
    const dialog = screen.getByRole("dialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Book 1 ticket" }));
    expect(await within(dialog).findByRole("heading", { name: /you.re booked/i })).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: /done/i }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await vi.waitFor(() => expect(urls(fetchMock).filter((u) => u === "/api/events")).toHaveLength(2));
    expect(urls(fetchMock)).toContain("/api/events/1/book");
  });

  it("closing the dialog without booking does not reload", async () => {
    const fetchMock = setup(listOnly());
    await screen.findByRole("heading", { name: "Harbour Lights Festival" });

    await userEvent.click(screen.getByRole("button", { name: /book harbour lights festival/i }));
    await userEvent.click(screen.getByRole("button", { name: /cancel/i }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
