import { User, Mail, Shield } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";

/**
 * AuthorCard - Display author information
 *
 * @param {Object} props
 * @param {Object} props.author - Author object with name, email, role. A
 *   former author, whose account was deleted, only has a name.
 */
export default function AuthorCard({ author }) {
  const { user } = useAuth();
  if (!author) return null;

  const getRoleBadgeVariant = (role) => {
    switch (role) {
      case "admin":
        return "destructive";
      case "author":
        return "primary";
      default:
        return "default";
    }
  };

  // Get initials for avatar
  const getInitials = (name) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Card className="py-4">
      <CardContent className="px-4">
        <div className="flex items-start gap-3">
          {/* Avatar */}
          <div className="flex-shrink-0">
            <div className="flex size-12 items-center justify-center rounded-full bg-work text-work-foreground">
              <span className="text-lg font-extrabold">
                {getInitials(author.name)}
              </span>
            </div>
          </div>

          {/* Author Info */}
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold break-words">{author.name}</h3>
              {user?.role === "admin" && author.role && (
                <Badge variant={getRoleBadgeVariant(author.role)}>
                  <Shield className="h-3 w-3 mr-1" />
                  {author.role}
                </Badge>
              )}
            </div>

            {user?.role === "admin" && author.email && (
              <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
                <Mail className="h-4 w-4 shrink-0" />
                <span className="break-all">{author.email}</span>
              </div>
            )}

            <p className="text-sm text-muted-foreground">Article author</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
