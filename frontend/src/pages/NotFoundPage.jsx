import { Link } from "react-router-dom";
import { primaryButton } from "../components/ui";

export default function NotFoundPage() {
  return (
    <section className="space-y-5 py-10">
      <h1 className="font-display text-4xl font-bold tracking-tight">Page not found</h1>
      <p className="max-w-prose text-muted">The address you opened does not exist, or the page has moved.</p>
      <Link to="/" className={primaryButton}>
        Back to events
      </Link>
    </section>
  );
}
