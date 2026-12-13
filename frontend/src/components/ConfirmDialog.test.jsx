import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ConfirmDialog from "./ConfirmDialog";

const setup = (props = {}) => {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(
    <ConfirmDialog
      title="Cancel this booking?"
      message="Your tickets will be returned."
      confirmLabel="Yes, cancel booking"
      cancelLabel="Keep booking"
      onConfirm={onConfirm}
      onCancel={onCancel}
      {...props}
    />,
  );
  return { onConfirm, onCancel };
};

describe("ConfirmDialog", () => {
  it("shows the question and both choices", () => {
    setup();

    expect(screen.getByRole("dialog", { name: /cancel this booking/i })).toBeInTheDocument();
    expect(screen.getByText("Your tickets will be returned.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Yes, cancel booking" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Keep booking" })).toBeInTheDocument();
  });

  it("starts with focus on the safe choice", () => {
    setup();

    expect(screen.getByRole("button", { name: "Keep booking" })).toHaveFocus();
  });

  it("confirms and cancels", async () => {
    const { onConfirm, onCancel } = setup();

    await userEvent.click(screen.getByRole("button", { name: "Yes, cancel booking" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole("button", { name: "Keep booking" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("closes with Escape", async () => {
    const { onCancel } = setup();

    await userEvent.keyboard("{Escape}");

    expect(onCancel).toHaveBeenCalled();
  });

  it("shows progress and disables the buttons while busy", () => {
    setup({ busy: true });

    expect(screen.getByRole("button", { name: /working/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Keep booking" })).toBeDisabled();
  });

  it("shows an error message", () => {
    setup({ error: "Something failed." });

    expect(screen.getByRole("alert")).toHaveTextContent("Something failed.");
  });
});
