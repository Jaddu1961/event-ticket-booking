/** Sample API events used by component tests. */
export const makeEvent = (overrides = {}) => ({
  id: 5,
  code: "HLF26",
  name: "Harbour Lights Festival",
  venue: "Marine Arena",
  category: "concert",
  date_time: "2099-08-14T14:30:00Z",
  ticket_price: "2400.00",
  seats_available: 5,
  has_started: false,
  ...overrides,
});

export const makeBooking = (overrides = {}) => ({
  id: 31,
  event: {
    id: 5,
    code: "HLF26",
    name: "Harbour Lights Festival",
    venue: "Marine Arena",
    category: "concert",
    date_time: "2099-08-14T14:30:00Z",
  },
  tickets: 2,
  total_price: "4800.00",
  booked_at: "2026-12-12T10:00:00Z",
  status: "confirmed",
  can_cancel: true,
  ...overrides,
});
