"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";

const destinations = [
  ["/", "Home", "home"],
  ["/categories", "Categories", "grid"],
  ["/studio", "My Packs", "cards"],
] as const;

export function Navigation() {
  const current = usePathname();
  return (
    <nav aria-label="Main navigation" className="site-nav">
      {destinations.map(([href, name, icon]) => (
        <Link key={href} href={href} prefetch={false} aria-current={current === href ? "page" : undefined}>
          <Icon name={icon} size={18} />{name}
        </Link>
      ))}
    </nav>
  );
}
