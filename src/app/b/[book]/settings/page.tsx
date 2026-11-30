import type { Metadata } from "next";
import CategoriesEditor from "@/components/CategoriesEditor";
import { bookParam } from "@/lib/bookParam";
import { categoryCounts } from "@/lib/categories";

export const metadata: Metadata = { title: "Settings" };

// Settings (from the book menu at the top right): the book's own settings, today its categories.
// Who's using this and the write keys moved to Account (2026-11-30).
export default async function Settings({ params }: { params: Promise<{ book: string }> }) {
  const book = await bookParam(params);
  const counts = await categoryCounts(book);
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 md:px-8 md:py-12">
      <h1 className="font-serif text-4xl leading-none md:text-5xl">Settings</h1>
      <CategoriesEditor counts={counts} />
    </main>
  );
}
