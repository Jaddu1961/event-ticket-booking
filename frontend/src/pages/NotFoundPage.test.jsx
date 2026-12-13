import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import NotFoundPage from "./NotFoundPage";
import { renderWithProviders } from "../test/helpers";

describe("NotFoundPage", () => {
  it("explains the page is missing and links home", () => {
    renderWithProviders(<NotFoundPage />);

    expect(screen.getByRole("heading", { name: /page not found/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /back to events/i })).toHaveAttribute("href", "/");
  });
});
