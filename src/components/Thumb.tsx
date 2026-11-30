"use client";

import { publicFileUrl } from "@/lib/storage";
import { categoryBySlug, tabClass } from "@/lib/book";
import type { Recipe } from "@/lib/types";
import { useBook } from "./BookContext";

// Recipe picture: the photo, else the handwritten page (Pencil page mode), else the original
// card's photo, else the title's first letter in large handwriting on the category's tab color (cream
// when the category is unknown), so a book with few photos still looks deliberate.
export function pictureUrl(recipe: Recipe, { handwriting = true } = {}): string {
  const original = recipe.originalFilePath && /\.(jpe?g|png)$/i.test(recipe.originalFilePath) ? recipe.originalFilePath : "";
  const page = handwriting && recipe.handwritingPath?.endsWith(".png") ? recipe.handwritingPath : "";
  if (recipe.photoPath) return publicFileUrl("photos", recipe.photoPath);
  if (page) return publicFileUrl("handwriting", page);
  return original && publicFileUrl("originals", original);
}

export default function Thumb({ recipe, className = "" }: { recipe: Recipe; className?: string }) {
  const { categories } = useBook();
  const src = pictureUrl(recipe);
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- Supabase public URLs, shown as is
      <img
        src={src}
        alt=""
        loading="lazy"
        className={`rounded-inner bg-field object-cover ${className}`}
      />
    );
  }
  const initial = recipe.title.trim().charAt(0).toUpperCase();
  const category = categoryBySlug(categories, recipe.category);
  const tint = category ? tabClass(category.color) : "bg-field";
  return (
    <div
      aria-hidden
      className={`flex items-center justify-center overflow-hidden rounded-inner ${tint} [container-type:inline-size] ${className}`}
    >
      <span className="thumb-initial font-hand text-ink">
        {initial}
      </span>
    </div>
  );
}
