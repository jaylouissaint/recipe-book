// The fixed parts of a recipe page: tag checkboxes and the colored side tabs.

// The tag checkboxes (trimmed 2026-10-29). Recipes may still carry ids of removed tags; they're
// kept in the database but not shown.
export const TAGS = [
  { id: "quick-easy", label: "Quick & Easy" },
  { id: "slow-cooker", label: "Slow Cooker" },
  { id: "one-pot", label: "One Pot/Pan" },
  { id: "air-fryer", label: "Air Fryer" },
  { id: "veg", label: "Veg" },
] as const;

// Favorites: the star on the recipe view (stored as a tag, so no database change).
export const FAVORITE = "family-favorite";

export function isFavorite(recipe: { tags: string[] }) {
  return recipe.tags.includes(FAVORITE);
}

// Every checkbox printed on the paper book's pages, so pasted Live Text of a page can skip them.
export const BOOK_TAG_LABELS = [
  "Quick & Easy", "Slow Cooker", "One Pot/Pan", "Kid Chef Friendly", "Everyday", "Make Ahead", "Pressure Cooker",
  "Air Fryer", "Family Favorite", "Special Occasion", "Veg", "Vegan", "Gluten Free", "Dairy Free", "Nut Free", "Kosher",
];

// Categories: each book's own list, edited in Settings (migration 006, the categories table). Recipes
// store the slug, which never changes, so renaming keeps recipes and links. Until the table exists
// (or if it can't be read) every book has DEFAULT_CATEGORIES, the original four.
export type Category = { id: string; slug: string; name: string; color: string };

// The tab colors a category can have, each tested with dark text (4.5:1) and the handwriting
// initial on placeholders (3:1). Full class names live here so Tailwind can see them; the database
// accepts only these ids.
export const CATEGORY_COLORS = [
  { id: "mustard", label: "Mustard", className: "bg-tab-mustard" },
  { id: "orange", label: "Orange", className: "bg-tab-orange" },
  { id: "pink", label: "Pink", className: "bg-tab-pink" },
  { id: "blue", label: "Blue", className: "bg-tab-blue" },
  { id: "mint", label: "Mint", className: "bg-tab-mint" },
  { id: "green", label: "Green", className: "bg-tab-green" },
  { id: "lilac", label: "Lilac", className: "bg-tab-lilac" },
  { id: "sand", label: "Sand", className: "bg-tab-sand" },
] as const;

// The book's side tabs have room for about this many.
export const MAX_CATEGORIES = 8;

export const DEFAULT_CATEGORIES: Category[] = [
  { id: "default-mains", slug: "mains", name: "Mains", color: "mustard" },
  { id: "default-sides", slug: "sides", name: "Sides", color: "orange" },
  { id: "default-desserts", slug: "desserts", name: "Desserts", color: "pink" },
  { id: "default-more", slug: "more", name: "More Recipes", color: "blue" },
];

export function tabClass(color: string) {
  return CATEGORY_COLORS.find((c) => c.id === color)?.className ?? "bg-field";
}

export function categoryBySlug(categories: Category[], slug: string) {
  return categories.find((c) => c.slug === slug);
}

// A category the book has: the one asked for if it's still there, else the first.
export function validCategory(categories: Category[], slug: string | undefined) {
  return (slug && categoryBySlug(categories, slug)?.slug) || categories[0]?.slug || "more";
}
