import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: {
    // The role spacing names from tailwind.config.ts, so `cn("px-4", "px-page")`
    // keeps the later one.
    theme: {
      spacing: [
        "inline",
        "stack",
        "field",
        "card",
        "card-lg",
        "section",
        "section-gap",
        "page",
      ],
    },
    classGroups: {
      "font-size": [
        {
          text: [
            "display",
            "h1",
            "h2",
            "h3",
            "title",
            "lead",
            "body",
            "label",
            "small",
            "caption",
            "overline",
            "figure",
          ],
        },
      ],
      // Elevation roles (system.css) so cn() resolves shadow conflicts.
      shadow: [
        {
          shadow: [
            "e0", "e1", "e2", "e3", "focus", "contact", "pi-1", "pi-2",
            "table", "toast", "ring-danger", "ring-warning", "ring-success",
            "edge-selected", "edge-active",
          ],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
