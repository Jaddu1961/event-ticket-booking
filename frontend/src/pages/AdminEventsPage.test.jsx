import { describe, it, expect, vi } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AdminEventsPage from "./AdminEventsPage";
import { makeEvent } from "../test/fixtures";
import { SESSION_KEY, fakeSession, jsonResponse, renderWithProviders } from "../test/helpers";

const EVENTS = [
  makeEvent({ id: 1, code: "HLF26", name: "Harbour Lights Festival", seats_available: 100 }),
  makeEvent({ id: 2, code: "JAZZ01", name: "Midnight Jazz Sessions", ticket_price: "900.00", seats_available: 0 }),
];

function setup(handler) {
  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify(fakeSession({ user: { id: 2, username: "boss", email: "b@x.com", is_admin: true } })),
  );
  const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (url, options = {}) => handler(url, options));
  renderWithProviders(<AdminEventsPage />);
  return fetchMock;
}

const listHandler = (events = EVENTS) => async () => jsonResponse(events);
const urls = (m) => m.mock.calls.map((c) => c[0]);
const calls = (m, method) => m.mock.calls.filter((c) => (c[1]?.method ?? "GET") === method);

describe("AdminEventsPage", () => {
  it("lists events with their key details", async () => {
    const fetchMock = setup(listHandler());

    expect(screen.getByText(/loading events/i)).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Harbour Lights Festival" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Manage events" })).toBeInTheDocument();
    expect(screen.getByText("HLF26")).toBeInTheDocument();
    expect(screen.getByText("100 seats")).toBeInTheDocument();
    expect(screen.getByText("Sold out")).toBeInTheDocument();
    expect(urls(fetchMock)).toEqual(["/api/events"]);
  });

  it("shows an empty state with an Add event button", async () => {
    setup(listHandler([]));

    expect(await screen.findByText(/no upcoming events/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /add event/i })).toBeInTheDocument();
  });

  it("explains a connection problem and retries", async () => {
    let n = 0;
    setup(async () => {
      n += 1;
      if (n === 1) throw new TypeError("Failed to fetch");
      return jsonResponse(EVENTS);
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(/could not reach the server/i);
    await userEvent.click(screen.getByRole("button", { name: /try again/i }));

    expect(await screen.findByRole("heading", { name: "Harbour Lights Festival" })).toBeInTheDocument();
  });

  it("adds an event and refreshes the list", async () => {
    const fetchMock = setup(async (url, options) =>
      options.method === "POST" ? jsonResponse(makeEvent({ id: 9, code: "NEW1" }), 201) : jsonResponse(EVENTS),
    );
    await screen.findByRole("heading", { name: "Harbour Lights Festival" });

    await userEvent.click(screen.getByRole("button", { name: /^add event$/i }));
    const dialog = screen.getByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText(/event code/i), "NEW1");
    await userEvent.type(within(dialog).getByLabelText(/^name/i), "New thing");
    await userEvent.type(within(dialog).getByLabelText(/venue/i), "Somewhere");
    fireEvent.change(within(dialog).getByLabelText(/date and time/i), { target: { value: "2099-01-01T10:30" } });
    await userEvent.type(within(dialog).getByLabelText(/ticket price/i), "100");
    await userEvent.type(within(dialog).getByLabelText(/seats available/i), "10");
    await userEvent.click(within(dialog).getByRole("button", { name: /^add event$/i }));

    expect(await screen.findByRole("status")).toHaveTextContent(/event added/i);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(calls(fetchMock, "POST")).toHaveLength(1);
    await vi.waitFor(() => expect(calls(fetchMock, "GET")).toHaveLength(2));
  });

  it("edits an event", async () => {
    const fetchMock = setup(async (url, options) =>
      options.method === "PUT" ? jsonResponse(EVENTS[0]) : jsonResponse(EVENTS),
    );
    await screen.findByRole("heading", { name: "Harbour Lights Festival" });

    await userEvent.click(screen.getByRole("button", { name: "Edit Harbour Lights Festival" }));
    await userEvent.click(screen.getByRole("button", { name: /save changes/i }));

    expect(await screen.findByRole("status")).toHaveTextContent(/event updated/i);
    expect(urls(fetchMock)).toContain("/api/events/1");
  });

  it("adds seats to an event", async () => {
    const fetchMock = setup(async (url, options) =>
      options.method === "POST" ? jsonResponse({ ...EVENTS[1], seats_available: 25 }) : jsonResponse(EVENTS),
    );
    await screen.findByRole("heading", { name: "Midnight Jazz Sessions" });

    await userEvent.click(screen.getByRole("button", { name: "Add seats to Midnight Jazz Sessions" }));
    await userEvent.type(screen.getByLabelText(/seats to add/i), "25");
    await userEvent.click(screen.getByRole("button", { name: /^add seats$/i }));

    expect(await screen.findByRole("status")).toHaveTextContent(/added 25 seats/i);
    expect(urls(fetchMock)).toContain("/api/events/2/add-seats");
    await vi.waitFor(() => expect(calls(fetchMock, "GET")).toHaveLength(2));
  });

  it("deletes an event after confirmation", async () => {
    const fetchMock = setup(async (url, options) =>
      options.method === "DELETE" ? { ok: true, status: 204 } : jsonResponse(EVENTS),
    );
    await screen.findByRole("heading", { name: "Harbour Lights Festival" });

    await userEvent.click(screen.getByRole("button", { name: "Delete Harbour Lights Festival" }));
    expect(screen.getByRole("dialog", { name: /delete this event/i })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /yes, delete event/i }));

    expect(await screen.findByRole("status")).toHaveTextContent(/event deleted/i);
    expect(calls(fetchMock, "DELETE")[0][0]).toBe("/api/events/1");
    await vi.waitFor(() => expect(calls(fetchMock, "GET")).toHaveLength(2));
  });

  it("does not delete when the admin keeps the event", async () => {
    const fetchMock = setup(listHandler());
    await screen.findByRole("heading", { name: "Harbour Lights Festival" });

    await userEvent.click(screen.getByRole("button", { name: "Delete Harbour Lights Festival" }));
    await userEvent.click(screen.getByRole("button", { name: /keep event/i }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(calls(fetchMock, "DELETE")).toHaveLength(0);
  });

  it("explains why an event with bookings cannot be deleted", async () => {
    setup(async (url, options) =>
      options.method === "DELETE"
        ? jsonResponse({ detail: "This event has bookings and cannot be deleted." }, 409)
        : jsonResponse(EVENTS),
    );
    await screen.findByRole("heading", { name: "Harbour Lights Festival" });

    await userEvent.click(screen.getByRole("button", { name: "Delete Harbour Lights Festival" }));
    await userEvent.click(screen.getByRole("button", { name: /yes, delete event/i }));

    expect(await within(screen.getByRole("dialog")).findByRole("alert")).toHaveTextContent(/has bookings/i);
    expect(screen.getByRole("heading", { name: "Harbour Lights Festival" })).toBeInTheDocument();
  });
});
