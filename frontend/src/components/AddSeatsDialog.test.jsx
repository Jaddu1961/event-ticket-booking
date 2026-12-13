import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AddSeatsDialog from "./AddSeatsDialog";
import { makeEvent } from "../test/fixtures";
import { jsonResponse, renderWithProviders } from "../test/helpers";

function setup() {
  const onClose = vi.fn();
  const onSaved = vi.fn();
  renderWithProviders(<AddSeatsDialog event={makeEvent({ seats_available: 100 })} onClose={onClose} onSaved={onSaved} />);
  return { onClose, onSaved };
}

const input = () => screen.getByLabelText(/seats to add/i);

describe("AddSeatsDialog", () => {
  it("shows the event and current seats", () => {
    setup();

    expect(screen.getByRole("dialog", { name: /add seats/i })).toBeInTheDocument();
    expect(screen.getByText("Harbour Lights Festival")).toBeInTheDocument();
    expect(screen.getByText(/100 seats available now/i)).toBeInTheDocument();
  });

  it("previews the new total as the admin types", async () => {
    setup();

    await userEvent.type(input(), "50");

    expect(screen.getByText(/new total: 150/i)).toBeInTheDocument();
  });

  it.each([[""], ["0"], ["-5"], ["2.5"]])("rejects %j without calling the API", async (value) => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    setup();

    if (value) await userEvent.type(input(), value);
    await userEvent.click(screen.getByRole("button", { name: /add seats/i }));

    expect(screen.getByText(/whole number of 1 or more/i)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("adds the seats and reports the updated event", async () => {
    const updated = makeEvent({ seats_available: 150 });
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(updated));
    const { onSaved } = setup();

    await userEvent.type(input(), "50");
    await userEvent.click(screen.getByRole("button", { name: /add seats/i }));

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledWith(updated, 50));
    expect(fetchMock.mock.calls[0][0]).toBe("/api/events/5/add-seats");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ seats: 50 });
  });

  it("shows the server's message when it fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ detail: "You do not have permission to perform this action." }, 403));
    setup();

    await userEvent.type(input(), "5");
    await userEvent.click(screen.getByRole("button", { name: /add seats/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/do not have permission/i);
  });

  it("closes with Cancel", async () => {
    const { onClose } = setup();

    await userEvent.click(screen.getByRole("button", { name: /cancel/i }));

    expect(onClose).toHaveBeenCalled();
  });
});
