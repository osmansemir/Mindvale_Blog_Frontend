import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

/**
 * AuthLayout - Half poster, half form, for signing in and up. On phones the
 * poster shrinks to a band above the form.
 *
 * @param {Object} props
 * @param {"tech"|"work"} props.tone - The poster's colour
 * @param {string} props.headline - The poster's big line
 */
export default function AuthLayout({ tone = "tech", headline, children }) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      <div
        className={cn(
          "flex flex-col justify-between gap-6 border-b-2 border-foreground p-6 sm:p-10 lg:border-r-2 lg:border-b-0 dark:border-border",
          tone === "work"
            ? "bg-work text-work-foreground"
            : "bg-tech text-tech-foreground",
        )}
      >
        <Link
          to="/"
          className="w-fit text-3xl font-extrabold tracking-tight outline-none focus-visible:underline"
        >
          Mindvale
        </Link>
        <p className="poster-title max-w-xl text-4xl sm:text-6xl lg:text-7xl">
          {headline}
        </p>
        <Link
          to="/"
          className="hidden w-fit font-semibold underline-offset-4 hover:underline lg:block"
        >
          Back to reading
        </Link>
      </div>
      <div className="flex items-center justify-center px-4 py-10 sm:px-10">
        {children}
      </div>
    </div>
  );
}
