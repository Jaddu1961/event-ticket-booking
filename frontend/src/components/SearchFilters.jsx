import { useState } from "react";
import { CATEGORIES } from "../utils/events";
import { textInput } from "./ui";

const EMPTY = { name: "", category: "", venue: "", date_from: "", date_to: "", min_price: "", max_price: "" };

/** Remove blank entries and trim the rest, so the page only sees real filters. */
function clean(draft) {
  const result = {};
  for (const [key, value] of Object.entries(draft)) {
    const trimmed = value.trim();
    if (trimmed) result[key] = trimmed;
  }
  return result;
}

/**
 * Search box, category chips and an expandable set of extra filters.
 * Categories apply immediately; everything else applies on Search / Enter.
 * `onSearch` always receives only the non-empty filters.
 */
export default function SearchFilters({ onSearch }) {
  const [draft, setDraft] = useState(EMPTY);
  const [expanded, setExpanded] = useState(false);

  const set = (field) => (e) => setDraft((d) => ({ ...d, [field]: e.target.value }));
  const hasFilters = Object.keys(clean(draft)).length > 0;

  function submit(e) {
    e.preventDefault();
    onSearch(clean(draft));
  }

  function pickCategory(value) {
    const next = { ...draft, category: draft.category === value ? "" : value };
    setDraft(next);
    onSearch(clean(next));
  }

  function clear() {
    setDraft(EMPTY);
    onSearch({});
  }

  const chip = (active) =>
    `rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
      active ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"
    }`;

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-line bg-white p-4 sm:p-5" role="search">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1.5">
          <label htmlFor="filter-name" className="block text-sm font-semibold">
            Event name
          </label>
          <input
            id="filter-name"
            type="search"
            className={textInput}
            placeholder="Search by event name"
            value={draft.name}
            onChange={set("name")}
          />
        </div>
        <button
          type="submit"
          className="rounded-full bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-deep"
        >
          Search
        </button>
      </div>

      <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
        <button type="button" className={chip(draft.category === "")} aria-pressed={draft.category === ""} onClick={() => pickCategory(draft.category)}>
          All
        </button>
        {CATEGORIES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            className={chip(draft.category === value)}
            aria-pressed={draft.category === value}
            onClick={() => pickCategory(value)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls="more-filters"
          onClick={() => setExpanded((open) => !open)}
          className="text-sm font-semibold text-brand underline-offset-4 hover:underline"
        >
          {expanded ? "Fewer filters" : "More filters"}
        </button>
        {hasFilters && (
          <button type="button" onClick={clear} className="text-sm font-semibold text-muted underline-offset-4 hover:underline">
            Clear filters
          </button>
        )}
      </div>

      {expanded && (
        <div id="more-filters" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Field id="filter-venue" label="Venue" value={draft.venue} onChange={set("venue")} />
          <Field id="filter-from" label="From date" type="date" value={draft.date_from} onChange={set("date_from")} />
          <Field id="filter-to" label="To date" type="date" value={draft.date_to} onChange={set("date_to")} />
          <Field id="filter-min" label="Min price (₹)" type="number" min="0" value={draft.min_price} onChange={set("min_price")} />
          <Field id="filter-max" label="Max price (₹)" type="number" min="0" value={draft.max_price} onChange={set("max_price")} />
        </div>
      )}
    </form>
  );
}

function Field({ id, label, ...props }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <input id={id} className={textInput} {...props} />
    </div>
  );
}
