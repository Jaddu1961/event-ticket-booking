import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Modal from "./Modal";

function setup() {
  const onClose = vi.fn();
  const view = render(
    <Modal labelledBy="t" onClose={onClose}>
      <h2 id="t">Title</h2>
      <button>first</button>
      <button data-autofocus>second</button>
      <button>third</button>
    </Modal>,
  );
  return { onClose, ...view };
}

describe("Modal", () => {
  it("is an accessible modal dialog named by its heading", () => {
    setup();

    const dialog = screen.getByRole("dialog", { name: "Title" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
  });

  it("focuses the element marked data-autofocus", () => {
    setup();

    expect(screen.getByText("second")).toHaveFocus();
  });

  it("closes on Escape and on backdrop click, but not on clicks inside", async () => {
    const { onClose } = setup();

    await userEvent.click(screen.getByText("first"));
    expect(onClose).not.toHaveBeenCalled();

    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByTestId("dialog-backdrop"));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("wraps Tab and Shift+Tab inside the dialog", async () => {
    setup();

    screen.getByText("third").focus();
    await userEvent.tab();
    expect(screen.getByText("first")).toHaveFocus();

    await userEvent.tab({ shift: true });
    expect(screen.getByText("third")).toHaveFocus();
  });

  it("locks scrolling while open and restores focus on unmount", () => {
    const opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();

    const { unmount } = setup();
    expect(document.body.style.overflow).toBe("hidden");
    unmount();

    expect(document.body.style.overflow).toBe("");
    expect(opener).toHaveFocus();
    opener.remove();
  });
});
