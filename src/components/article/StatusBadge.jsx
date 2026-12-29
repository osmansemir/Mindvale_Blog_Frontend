import { Scroll } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Hourglass } from "lucide-react";
import { BookOpenCheck } from "lucide-react";
import { BookX } from "lucide-react";

/** Shows a status. `label` replaces the text, for the status of changes. */
export default function StatusBadge({ status, label, className }) {
  const statusConfig = {
    draft: {
      label: "Draft",
      className: "bg-card",
      icon: <Scroll className="size-3 mr-2" />,
    },
    pending: {
      label: "Pending Review",
      className: "bg-work text-work-foreground",
      icon: <Hourglass className="size-3 mr-2" />,
    },
    approved: {
      label: "Approved",
      className: "bg-places text-places-foreground",
      icon: <BookOpenCheck className="size-3 mr-2" />,
    },
    rejected: {
      label: "Rejected",
      className: "bg-food text-food-foreground",
      icon: <BookX className="size-3 mr-2" />,
    },
  };

  const config = statusConfig[status] || statusConfig.draft;

  return (
    <Badge
      variant="outline"
      className={cn("border-foreground", config.className, className)}
    >
      {config.icon}
      {label ?? config.label}
    </Badge>
  );
}
