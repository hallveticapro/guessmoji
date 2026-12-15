import type { Metadata } from "next";
import Link from "next/link";
import { Emoji } from "@/components/ui/Emoji";
import { Icon } from "@/components/ui/Icon";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center px-5 py-8 text-center">
      <div
        aria-hidden="true"
        className="mb-5 flex items-center gap-1 font-display text-[clamp(5rem,15vw,10rem)] leading-none font-semibold text-teal-700"
      >
        4<Emoji value="🧐" />4
      </div>
      <h1 className="text-3xl text-balance sm:text-5xl">
        We can’t find that page
      </h1>
      <p className="mt-4 max-w-sm text-lg text-balance text-[var(--body)]">
        Check the link or pick a new set of clues to play.
      </p>
      <Link
        href="/categories"
        prefetch={false}
        className="button button-yellow mt-7"
      >
        <Icon name="grid" /> Choose a category
      </Link>
    </section>
  );
}
