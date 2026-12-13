import { describe, it, expect, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthProvider, useAuth } from "./AuthContext";
import { SESSION_KEY, fakeSession, jsonResponse } from "../test/helpers";

function Probe() {
  const { user, isAuthenticated, isAdmin, login, register, logout } = useAuth();
  return (
    <div>
      <p data-testid="who">{isAuthenticated ? user.username : "anonymous"}</p>
      <p data-testid="admin">{String(isAdmin)}</p>
      <button onClick={() => login("alice", "pw").catch(() => {})}>login</button>
      <button onClick={() => register({ username: "bob", email: "b@x.com", password: "pw" })}>register</button>
      <button onClick={logout}>logout</button>
    </div>
  );
}

const setup = () => render(<AuthProvider><Probe /></AuthProvider>);

describe("AuthProvider", () => {
  it("starts anonymous when nothing is stored", () => {
    setup();

    expect(screen.getByTestId("who")).toHaveTextContent("anonymous");
  });

  it("restores a saved session on load", () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(fakeSession()));

    setup();

    expect(screen.getByTestId("who")).toHaveTextContent("alice");
  });

  it("ignores a corrupted saved session", () => {
    localStorage.setItem(SESSION_KEY, "{not json");

    setup();

    expect(screen.getByTestId("who")).toHaveTextContent("anonymous");
  });

  it("login stores the token and exposes the user", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ access: "abc", refresh: "r", user: { id: 1, username: "alice", email: "a@x.com", is_admin: true } }),
    );
    setup();

    await userEvent.click(screen.getByText("login"));

    expect(await screen.findByText("alice")).toBeInTheDocument();
    expect(screen.getByTestId("admin")).toHaveTextContent("true");
    expect(JSON.parse(localStorage.getItem(SESSION_KEY)).access).toBe("abc");
  });

  it("a failed login leaves the user anonymous", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ detail: "bad" }, 401));
    setup();

    await userEvent.click(screen.getByText("login"));

    expect(screen.getByTestId("who")).toHaveTextContent("anonymous");
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it("register calls the API without logging the user in", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ id: 2, username: "bob" }, 201));
    setup();

    await userEvent.click(screen.getByText("register"));

    expect(fetchMock.mock.calls[0][0]).toBe("/api/auth/register");
    expect(screen.getByTestId("who")).toHaveTextContent("anonymous");
  });

  it("logout clears the session", async () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(fakeSession()));
    setup();

    await userEvent.click(screen.getByText("logout"));

    expect(screen.getByTestId("who")).toHaveTextContent("anonymous");
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it("logs the user out when the API reports an expired session", () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(fakeSession()));
    setup();

    act(() => {
      window.dispatchEvent(new Event("doorlist:session-expired"));
    });

    expect(screen.getByTestId("who")).toHaveTextContent("anonymous");
  });

  it("useAuth throws when used outside the provider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<Probe />)).toThrow(/AuthProvider/);
    spy.mockRestore();
  });
});
