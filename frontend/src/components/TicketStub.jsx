/**
 * Decorative ticket used on the sign-in pages: the memorable element of the design.
 * The notches and dashed perforation are drawn with plain CSS. Purely visual (aria-hidden).
 */
export default function TicketStub() {
  return (
    <div aria-hidden="true" className="relative w-full max-w-md -rotate-3 drop-shadow-[0_24px_40px_rgba(0,0,0,0.35)]">
      <div className="flex overflow-hidden rounded-2xl bg-paper text-ink">
        <div className="flex-1 space-y-6 p-6">
          <div>
            <p className="text-sm font-semibold text-brand">Concert</p>
            <p className="mt-1 font-display text-3xl font-bold leading-tight">Harbour Lights Festival</p>
          </div>
          <div className="space-y-0.5 text-sm">
            <p className="font-semibold">Marine Arena</p>
            <p className="text-muted">Fri 14 Aug, 8:00 pm</p>
          </div>
        </div>

        {/* perforation */}
        <div className="relative w-0 border-l-2 border-dashed border-ink/25">
          <span className="absolute -left-3 -top-3 size-6 rounded-full bg-ink" />
          <span className="absolute -bottom-3 -left-3 size-6 rounded-full bg-ink" />
        </div>

        <div className="flex w-28 flex-col items-center justify-center gap-1 bg-brand p-4 text-white">
          <p className="text-sm font-medium">Admit</p>
          <p className="font-display text-5xl font-bold leading-none">2</p>
          <p className="mt-2 text-sm font-semibold">₹2,400</p>
        </div>
      </div>
    </div>
  );
}
