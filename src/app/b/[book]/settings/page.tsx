import type { Metadata } from "next";
import BookSwitch from "@/components/BookSwitch";
import CategoriesEditor from "@/components/CategoriesEditor";
import Link from "next/link";
import { ChevronRightIcon } from "@/components/Icons";
import UnlockForm from "@/components/UnlockForm";
import { BOOK_IDS, bookPath } from "@/lib/books";
import { bookParam } from "@/lib/bookParam";
import { categoryCounts } from "@/lib/categories";

export const metadata: Metadata = { title: "Settings" };

export default async function Settings({ params }: { params: Promise<{ book: string }> }) {
  const book = await bookParam(params);
  const counts = await categoryCounts(book);
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 md:px-8 md:py-12">
      <h1 className="font-serif text-4xl leading-none md:text-5xl">Settings</h1>
      <section aria-labelledby="who" className="rounded-card bg-surface p-6 shadow-card">
        <h2 id="who" className="mb-1 text-lg font-semibold">
          Who’s using this
        </h2>
        <p className="mb-4 text-body text-muted">
          Each book has its own recipes, groceries and week. This device remembers which one to open.
        </p>
        <BookSwitch />
      </section>
      <CategoriesEditor counts={counts} />
      <section aria-labelledby="editing" className="rounded-card bg-surface p-6 shadow-card">
        <h2 id="editing" className="mb-1 text-lg font-semibold">
          Editing
        </h2>
        <p className="mb-4 text-body text-muted">
          Each book has its own write key.
        </p>
        <div className="divide-y divide-divider">
          {BOOK_IDS.map((book) => (
            <div key={book} className="py-4 first:pt-0 last:pb-0">
              <UnlockForm book={book} />
            </div>
          ))}
        </div>
      </section>
      <Link
        href={bookPath(book, "/help")}
        className="flex items-center justify-between gap-3 rounded-card bg-surface p-6 shadow-card hover:bg-field"
      >
        <span>
          <span className="block text-lg font-semibold">How to Use</span>
          <span className="block text-body text-muted">Adding recipes, the Apple Pencil, cooking, groceries, keys and offline.</span>
        </span>
        <ChevronRightIcon className="size-5 shrink-0 text-muted" />
      </Link>
    </main>
  );
}
