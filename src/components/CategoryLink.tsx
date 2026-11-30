"use client";

import Link from "next/link";
import { categoryBySlug } from "@/lib/book";
import { useBook } from "./BookContext";

// "in Mains" on the recipe page: opens the Library showing that category. Nothing if the book no
// longer has the category.
export default function CategoryLink({ slug }: { slug: string }) {
  const { categories, path } = useBook();
  const category = categoryBySlug(categories, slug);
  if (!category) return null;
  return (
    <Link href={path(`/library?category=${category.slug}`)} className="text-body text-muted underline underline-offset-4">
      in {category.name}
    </Link>
  );
}
