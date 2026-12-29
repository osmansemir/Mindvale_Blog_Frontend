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

/** Admin Dashboard - the starting point of every admin page */
function Admin() {
  return (
    <main className="container mx-auto px-4 py-8 max-w-4xl">
      <h1 className="text-3xl font-bold">Admin Dashboard</h1>
      <p className="text-muted-foreground mt-1">
        Everything you look after on Mindvale
      </p>
      <ul className="grid gap-4 sm:grid-cols-2 mt-6">
        {SECTIONS.map(({ to, title, description, icon }) => {
          const Icon = icon;
          return (
            <li key={to}>
              <Link to={to} className="block h-full">
                <Card className="h-full transition-colors hover:bg-muted/50">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Icon className="size-5" />
                      {title}
                    </CardTitle>
                    <CardDescription>{description}</CardDescription>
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
