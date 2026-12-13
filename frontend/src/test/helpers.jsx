import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";

/** Build a fetch Response-like object for mocking `fetch`. */
export function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

export const SESSION_KEY = "doorlist.session";

export const fakeSession = (overrides = {}) => ({
  access: "access-token",
  user: { id: 1, username: "alice", email: "alice@example.com", is_admin: false },
  ...overrides,
});

/** Render a component inside a router and the auth provider. */
export function renderWithProviders(ui, { route = "/" } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>{ui}</AuthProvider>
    </MemoryRouter>,
  );
}
