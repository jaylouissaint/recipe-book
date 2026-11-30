"use client";

import { createContext, useContext } from "react";
import { type Category, DEFAULT_CATEGORIES } from "@/lib/book";
import { BOOKS, type BookId, bookPath } from "@/lib/books";

// Which book the page on screen belongs to, for client components: its name, its categories (in
// order, from Settings), and `path()` to make links that stay in it ("/library" -> "/jay/library"
// in Jay's book).
const BookContext = createContext<{ book: BookId; categories: Category[] }>({ book: "ramiya", categories: DEFAULT_CATEGORIES });

export function BookProvider({ book, categories, children }: { book: BookId; categories: Category[]; children: React.ReactNode }) {
  return <BookContext.Provider value={{ book, categories }}>{children}</BookContext.Provider>;
}

export function useBook() {
  const { book: id, categories } = useContext(BookContext);
  return { ...BOOKS[id], id, categories, path: (p: string) => bookPath(id, p) };
}
