import { apiRequest } from "./client";

export const fetchMyBookings = () => apiRequest("/api/bookings/me");

export const cancelBooking = (bookingId) => apiRequest(`/api/bookings/${bookingId}/cancel`, { method: "POST" });
