import { apiRequest } from "./client";

/**
 * Upcoming events. With no filters this is the plain list; otherwise the search endpoint.
 * @param {Record<string,string>} filters name, venue, category, date_from, date_to, min_price, max_price
 */
export function fetchEvents(filters = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && String(value).trim() !== "") params.set(key, String(value).trim());
  }
  const query = params.toString();
  return apiRequest(query ? `/api/events/search?${query}` : "/api/events");
}

export const bookTickets = (eventId, tickets) =>
  apiRequest(`/api/events/${eventId}/book`, { method: "POST", body: { tickets } });

// ---- admin-only calls (the server rejects them for regular users) ----
export const createEvent = (data) => apiRequest("/api/events", { method: "POST", body: data });

export const updateEvent = (id, data) => apiRequest(`/api/events/${id}`, { method: "PUT", body: data });

export const deleteEvent = (id) => apiRequest(`/api/events/${id}`, { method: "DELETE" });

export const addSeats = (id, seats) => apiRequest(`/api/events/${id}/add-seats`, { method: "POST", body: { seats } });
