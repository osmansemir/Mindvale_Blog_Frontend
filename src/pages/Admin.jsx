import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";
import { useArticles } from "../hooks/useArticles";
import { ClipboardCheck, FileText, PenSquare, Users } from "lucide-react";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";

const SECTIONS = [
  {
    to: "/admin/review-queue",
    title: "Review Queue",
    description: "New articles and changes that wait for your review",
    icon: ClipboardCheck,
  },
  {
    to: "/admin/users",
    title: "Manage Users",
    description: "Accounts, roles and the articles each person wrote",
    icon: Users,
  },
  {
    to: "/articles/my-articles",
    title: "My Articles",
    description: "Your own drafts and published articles",
    icon: FileText,
  },
  {
    to: "/articles/new",
    title: "Write",
    description: "Start a new article",
    icon: PenSquare,
  },
];

// Each section gets a colour of the Poster palette, in turn
const TILE_COLOURS = [
  "bg-tech text-tech-foreground",
  "bg-work text-work-foreground",
  "bg-places text-places-foreground",
  "bg-food text-food-foreground",
];

/** Admin Dashboard - the starting point of every admin page */
function Admin() {
  const { getPendingArticles } = useArticles();
  // What waits for review. The page works without it, so a failure hides it.
  const [queue, setQueue] = useState(null);

  useEffect(() => {
    let isCurrent = true;
    getPendingArticles().then(
      (loaded) => isCurrent && setQueue(loaded),
      () => {},
    );
    return () => {
      isCurrent = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-5 py-8 sm:px-8">
      <div>
        <h1 className="poster-title text-4xl sm:text-5xl">Admin Dashboard</h1>
        <p className="mt-2 text-muted-foreground">
          Everything you look after on Mindvale
        </p>
      </div>

      {queue && (
        <section
          aria-label="Waiting for review"
          className="flex flex-col gap-4 border-2 border-foreground bg-work p-5 text-work-foreground sm:flex-row sm:items-center"
        >
          <div className="flex-1">
            <p className="poster-title text-3xl">
              {queue.totalItems === 0
                ? "Nothing waits for review"
                : `${queue.totalItems} waiting for review`}
            </p>
            {queue.items[0] && (
              <p className="mt-2 text-sm">Next up: {queue.items[0].title}</p>
            )}
          </div>
          {queue.totalItems > 0 && (
            <Button asChild>
              <Link to={`/admin/review-queue?article=${queue.items[0]._id}`}>
                Open the queue
              </Link>
            </Button>
          )}
        </section>
      )}

      <ul className="grid gap-4 sm:grid-cols-2">
        {SECTIONS.map(({ to, title, description, icon }, index) => {
          const Icon = icon;
          const colour = TILE_COLOURS[index % TILE_COLOURS.length];
          return (
            <li key={to}>
              <Link
                to={to}
                className="block h-full rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <Card
                  className={`h-full border-foreground transition-transform hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${colour}`}
                >
                  <CardHeader>
                    <CardTitle className="poster-title flex items-center gap-2 text-2xl">
                      <Icon className="size-6" aria-hidden="true" />
                      {title}
                    </CardTitle>
                    <CardDescription className="text-current">
                      {description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}

export default Admin;
