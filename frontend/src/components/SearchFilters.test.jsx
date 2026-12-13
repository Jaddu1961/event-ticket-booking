import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SearchFilters from "./SearchFilters";

const setup = () => {
  const onSearch = vi.fn();
  render(<SearchFilters onSearch={onSearch} />);
  return onSearch;
};

describe("SearchFilters", () => {
  it("searches by event name", async () => {
    const onSearch = setup();

    await userEvent.type(screen.getByLabelText(/event name/i), "  jazz ");
    await userEvent.click(screen.getByRole("button", { name: /^search$/i }));

    expect(onSearch).toHaveBeenCalledWith({ name: "jazz" });
  });

  it("searches when Enter is pressed in the name box", async () => {
    const onSearch = setup();

    await userEvent.type(screen.getByLabelText(/event name/i), "rock{Enter}");

    expect(onSearch).toHaveBeenCalledWith({ name: "rock" });
  });

  it("applies a category straight away", async () => {
    const onSearch = setup();

    await userEvent.click(screen.getByRole("button", { name: "Sports" }));

    expect(onSearch).toHaveBeenCalledWith({ category: "sports" });
    expect(screen.getByRole("button", { name: "Sports" })).toHaveAttribute("aria-pressed", "true");
  });

  it("clicking the active category again removes it", async () => {
    const onSearch = setup();

    await userEvent.click(screen.getByRole("button", { name: "Sports" }));
    await userEvent.click(screen.getByRole("button", { name: "Sports" }));

    expect(onSearch).toHaveBeenLastCalledWith({});
  });

  it("offers an All option that clears the category", async () => {
    const onSearch = setup();

    await userEvent.click(screen.getByRole("button", { name: "Theatre" }));
    await userEvent.click(screen.getByRole("button", { name: "All" }));

    expect(onSearch).toHaveBeenLastCalledWith({});
  });

  it("keeps the typed name when a category is picked", async () => {
    const onSearch = setup();

    await userEvent.type(screen.getByLabelText(/event name/i), "night");
    await userEvent.click(screen.getByRole("button", { name: "Concert" }));

    expect(onSearch).toHaveBeenCalledWith({ name: "night", category: "concert" });
  });

  it("hides the extra filters until asked", async () => {
    setup();

    expect(screen.queryByLabelText(/venue/i)).not.toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: /more filters/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    for (const label of [/venue/i, /from date/i, /to date/i, /min price/i, /max price/i]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
  });

  it("sends venue, dates and prices", async () => {
    const onSearch = setup();

    await userEvent.click(screen.getByRole("button", { name: /more filters/i }));
    await userEvent.type(screen.getByLabelText(/venue/i), "Arena");
    await userEvent.type(screen.getByLabelText(/from date/i), "2026-12-20");
    await userEvent.type(screen.getByLabelText(/to date/i), "2026-12-31");
    await userEvent.type(screen.getByLabelText(/min price/i), "100");
    await userEvent.type(screen.getByLabelText(/max price/i), "900");
    await userEvent.click(screen.getByRole("button", { name: /^search$/i }));

    expect(onSearch).toHaveBeenCalledWith({
      venue: "Arena",
      date_from: "2026-12-20",
      date_to: "2026-12-31",
      min_price: "100",
      max_price: "900",
    });
  });

  it("shows Clear filters only when something is set, and resets everything", async () => {
    const onSearch = setup();
    expect(screen.queryByRole("button", { name: /clear filters/i })).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(/event name/i), "jazz");
    await userEvent.click(screen.getByRole("button", { name: /clear filters/i }));

    expect(onSearch).toHaveBeenLastCalledWith({});
    expect(screen.getByLabelText(/event name/i)).toHaveValue("");
    expect(screen.queryByRole("button", { name: /clear filters/i })).not.toBeInTheDocument();
  });
});
