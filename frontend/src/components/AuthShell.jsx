import { Link } from "react-router-dom";
import TicketStub from "./TicketStub";

/** Two-column frame shared by the sign-in and sign-up pages. */
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="hidden flex-col justify-between bg-ink p-12 text-white lg:flex">
        <Link to="/" className="font-display text-3xl font-bold tracking-tight">
          Doorlist
        </Link>
        <div className="flex flex-col gap-14">
          <div className="flex justify-center">
            <TicketStub />
          </div>
          <div className="max-w-md space-y-3">
            <p className="font-display text-4xl font-bold leading-tight">
              Tickets for the nights worth leaving the house for.
            </p>
            <p className="text-lg text-white/70">
              Browse what is on, choose how many seats you need, and keep every booking in one place.
            </p>
          </div>
        </div>
        <p className="text-sm text-white/50">Concerts, conferences, sports and theatre.</p>
      </aside>

      <main className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md space-y-8">
          <Link to="/" className="font-display text-3xl font-bold tracking-tight text-brand lg:hidden">
            Doorlist
          </Link>
          <div className="space-y-2">
            <h1 className="font-display text-4xl font-bold tracking-tight">{title}</h1>
            <p className="text-muted">{subtitle}</p>
          </div>
          {children}
          <p className="text-sm text-muted">{footer}</p>
        </div>
      </main>
    </div>
  );
}
