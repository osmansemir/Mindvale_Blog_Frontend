import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";

/** Copies the address of the page, to share an article */
export default function CopyLinkButton() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("The link couldn't be copied. Copy it from the address bar.");
    }
  };

  return (
    <Button variant="outline" size="sm" onClick={copy} className="w-fit">
      {copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}
      {copied ? "Link copied" : "Copy link"}
    </Button>
  );
}
