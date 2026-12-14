"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, HeartHandshake } from "lucide-react";
import Text from "@/components/ui/text";
import Box from "@/components/ui/box";
import { useAuth } from "@/hooks/use-auth";

const PORTALS = [
  { key: "learner", label: "Learner", href: "/dashboard", icon: GraduationCap },
  { key: "sponsor", label: "Sponsor", href: "/sponsor/dashboard", icon: HeartHandshake },
];

/**
 * Segmented toggle to switch between the Learner and Sponsor portals. Shown only
 * to accounts that hold BOTH capabilities (e.g. someone who attends a course and
 * also sponsors others). Middleware + the route-group layouts grant such an
 * account access to both portals; this is how they move between them.
 */
export function PortalSwitcher() {
  const { capabilities } = useAuth();
  const pathname = usePathname();

  const isDual = !!(capabilities?.learner && capabilities?.sponsor);
  if (!isDual) return null;

  const current = pathname.startsWith("/sponsor") ? "sponsor" : "learner";

  return (
    <Box
      role="group"
      aria-label="Switch portal"
      className="hidden items-center gap-0.5 rounded-full border border-border bg-surface-muted p-0.5 sm:flex"
    >
      {PORTALS.map(({ key, label, href, icon: Icon }) => {
        const active = key === current;
        return (
          <Link
            key={key}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              active
                ? "bg-card text-foreground shadow-sm ring-1 ring-border"
                : "text-foreground-muted hover:text-foreground"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <Text as="span">{label}</Text>
          </Link>
        );
      })}
    </Box>
  );
}
