import { describe, it, expect, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import EventFormDialog from "./EventFormDialog";
import { makeEvent } from "../test/fixtures";
import { jsonResponse, renderWithProviders } from "../test/helpers";

function setup(event = null) {
  const onClose = vi.fn();
  const onSaved = vi.fn();
  renderWithProviders(<EventFormDialog event={event} onClose={onClose} onSaved={onSaved} />);
  return { onClose, onSaved };
}

async function fillValid() {
  await userEvent.type(screen.getByLabelText(/event code/i), "ROCK1");
  await userEvent.type(screen.getByLabelText(/^name/i), "Rock Night");
  await userEvent.type(screen.getByLabelText(/venue/i), "City Arena");
  fireEvent.change(screen.getByLabelText(/date and time/i), { target: { value: "2099-01-01T10:30" } });
  await userEvent.type(screen.getByLabelText(/ticket price/i), "750.50");
  await userEvent.type(screen.getByLabelText(/seats available/i), "200");
}

describe("EventFormDialog (create)", () => {
  it("opens as an empty Add event form", () => {
    setup();

    expect(screen.getByRole("dialog", { name: /add event/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/event code/i)).toHaveValue("");
    expect(screen.getByLabelText(/category/i)).toHaveValue("concert");
  });

  it("offers the four categories", () => {
    setup();

    const options = screen.getAllByRole("option").map((o) => o.textContent);
    expect(options).toEqual(["Concert", "Conference", "Sports", "Theatre"]);
  });

  it("asks for the required fields before calling the API", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    setup();

    await userEvent.click(screen.getByRole("button", { name: /add event/i }));

    for (const text of [/enter an event code/i, /enter a name/i, /enter a venue/i, /choose a date and time/i, /enter a ticket price/i, /enter the number of seats/i]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a negative price and a fractional seat count", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    setup();
    await fillValid();
    await userEvent.clear(screen.getByLabelText(/ticket price/i));
    await userEvent.type(screen.getByLabelText(/ticket price/i), "-5");
    await userEvent.clear(screen.getByLabelText(/seats available/i));
    await userEvent.type(screen.getByLabelText(/seats available/i), "2.5");

    await userEvent.click(screen.getByRole("button", { name: /add event/i }));

    expect(screen.getByText(/price must be 0 or more/i)).toBeInTheDocument();
    expect(screen.getByText(/seats must be a whole number/i)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("creates the event", async () => {
    const created = makeEvent({ id: 9, code: "ROCK1" });
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(created, 201));
    const { onSaved } = setup();

    await fillValid();
    await userEvent.click(screen.getByRole("button", { name: /add event/i }));

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledWith(created, "created"));
    expect(fetchMock.mock.calls[0][0]).toBe("/api/events");
    expect(fetchMock.mock.calls[0][1].method).toBe("POST");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      code: "ROCK1",
      name: "Rock Night",
      venue: "City Arena",
      category: "concert",
      date_time: new Date("2099-01-01T10:30").toISOString(),
      ticket_price: "750.50",
      seats_available: 200,
    });
  });

  it("shows a duplicate event code error next to the code field", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ code: ["An event with code 'ROCK1' already exists."] }, 400),
    );
    const { onSaved } = setup();

    await fillValid();
    await userEvent.click(screen.getByRole("button", { name: /add event/i }));

    expect(await screen.findByText(/already exists/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/event code/i)).toHaveAttribute("aria-invalid", "true");
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("shows a general message for non-field errors", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    setup();

    await fillValid();
    await userEvent.click(screen.getByRole("button", { name: /add event/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/could not reach the server/i);
  });

  it("closes with Cancel", async () => {
    const { onClose } = setup();

    await userEvent.click(screen.getByRole("button", { name: /cancel/i }));

    expect(onClose).toHaveBeenCalled();
  });
});

describe("EventFormDialog (edit)", () => {
  it("is prefilled with the event's details", () => {
    setup(makeEvent());

    expect(screen.getByRole("dialog", { name: /edit event/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/event code/i)).toHaveValue("HLF26");
    expect(screen.getByLabelText(/^name/i)).toHaveValue("Harbour Lights Festival");
    expect(screen.getByLabelText(/venue/i)).toHaveValue("Marine Arena");
    expect(screen.getByLabelText(/ticket price/i)).toHaveValue(2400);
    expect(screen.getByLabelText(/seats available/i)).toHaveValue(5);
  });

  it("saves changes with PUT", async () => {
    const saved = makeEvent({ name: "Renamed" });
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(saved));
    const { onSaved } = setup(makeEvent());

    await userEvent.clear(screen.getByLabelText(/^name/i));
    await userEvent.type(screen.getByLabelText(/^name/i), "Renamed");
    await userEvent.click(screen.getByRole("button", { name: /save changes/i }));

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledWith(saved, "updated"));
    expect(fetchMock.mock.calls[0][0]).toBe("/api/events/5");
    expect(fetchMock.mock.calls[0][1].method).toBe("PUT");
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(sent.name).toBe("Renamed");
    expect(sent.code).toBe("HLF26");
    expect(sent.date_time).toBe("2099-08-14T14:30:00.000Z");
  });
});
