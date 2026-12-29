import { Link } from "react-router-dom";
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
  return (
    <main className="container mx-auto px-4 py-8 max-w-4xl">
      <h1 className="poster-title text-4xl sm:text-5xl">Admin Dashboard</h1>
      <p className="text-muted-foreground mt-1">
        Everything you look after on Mindvale
      </p>
      <ul className="grid gap-4 sm:grid-cols-2 mt-6">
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
