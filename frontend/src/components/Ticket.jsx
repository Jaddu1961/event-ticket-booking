/**
 * The ticket shape shared by event cards and booking cards: details on the left,
 * a dashed perforation with a notch at each end, and a coloured stub.
 * On narrow screens the stub sits below and the perforation turns horizontal.
 */
export default function Ticket({ color, main, stub, muted = false }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm sm:flex-row">
      <div className="flex-1 space-y-4 p-6">{main}</div>

      <div
        aria-hidden="true"
        className="relative border-t-2 border-dashed border-ink/20 sm:self-stretch sm:border-l-2 sm:border-t-0"
      >
        <span className="absolute -left-3 -top-3 size-6 rounded-full border border-line bg-paper" />
        <span className="absolute -right-3 -top-3 size-6 rounded-full border border-line bg-paper sm:-bottom-3 sm:left-[-0.75rem] sm:right-auto sm:top-auto" />
      </div>

      <div
        className="flex items-center justify-between gap-4 p-6 text-white sm:w-48 sm:flex-col sm:justify-center sm:text-center"
        style={{ backgroundColor: muted ? "#6b6f87" : color }}
      >
        {stub}
      </div>
    </article>
  );
}
