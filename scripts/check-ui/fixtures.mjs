// Made-up recipes, groceries and meals for the look check (scripts/check-ui/run.mjs). Nothing here
// is a real recipe; links point at example.com. Dates are relative to today, so Home's week and
// "Haven't made in a while" always have something to show.

const day = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const ago = (days) => new Date(Date.now() - days * 86_400_000).toISOString();
let n = 0;
const id = () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;

function recipe(book, fields) {
  const { ingredients = [], steps = [], ...rest } = fields;
  return {
    id: id(),
    book,
    servings: null,
    prep_min: null,
    cook_min: null,
    category: "mains",
    tags: [],
    notes: null,
    source: "typed",
    original_file_path: null,
    handwriting_path: null,
    created_at: ago(60),
    deleted_at: null,
    author: null,
    source_name: null,
    source_url: null,
    photo_path: null,
    description: null,
    times_cooked: 0,
    last_cooked_at: null,
    imported: false,
    ...rest,
    ingredient_groups: ingredients.map(([name, items], position) => ({
      name,
      position,
      ingredients: items.map(([quantity, unit, item], i) => ({ quantity, unit, item, position: i })),
    })),
    step_groups: steps.map(([title, subs = []], position) => ({
      title,
      position,
      steps: subs.map((text, i) => ({ text, position: i })),
    })),
  };
}

export const recipes = [
  recipe("ramiya", {
    slug: "sample-lemon-chicken",
    title: "Sample lemon chicken",
    servings: 4,
    prep_min: 15,
    cook_min: 35,
    tags: ["quick-easy", "family-favorite"],
    author: "Test Kitchen",
    photo_path: "sample-lemon-chicken.jpg",
    description: "A made-up weeknight dinner for checking the layout.",
    notes: "Pretend note: rest the chicken for five minutes.",
    times_cooked: 5,
    last_cooked_at: ago(40),
    ingredients: [
      ["marinade", [["1/3", "c", "lemon juice"], ["2", "TB", "olive oil"], ["3", "", "garlic cloves, minced"]]],
      ["", [["2", "lbs", "chicken thighs"], ["", "", "pinch of salt"], ["1 1/2", "tsp", "dried thyme"]]],
    ],
    steps: [
      ["marinate the chicken", ["at least 30 min", "or overnight in the fridge"]],
      ["roast at 425°F", ["turn once halfway"]],
      ["rest and serve"],
    ],
  }),
  recipe("ramiya", {
    slug: "sample-roast-potatoes",
    title: "Sample roast potatoes",
    category: "sides",
    servings: 6,
    cook_min: 45,
    ingredients: [["", [["3", "lbs", "small potatoes"], ["4", "TB", "butter"]]]],
    steps: [["roast until golden"]],
  }),
  recipe("ramiya", {
    slug: "sample-cookies",
    title: "Sample chocolate cookies",
    category: "desserts",
    servings: 24,
    prep_min: 20,
    cook_min: 12,
    imported: true,
    source_name: "Example Bakes",
    source_url: "https://example.com/sample-cookies",
    photo_path: "sample-cookies.jpg",
    times_cooked: 2,
    last_cooked_at: ago(30),
    ingredients: [["", [["2 1/4", "c", "flour"], ["1", "c", "butter"], ["2", "c", "chocolate chips"]]]],
    steps: [["cream the butter and sugar"], ["fold in the chips"], ["bake 12 min"]],
  }),
  recipe("ramiya", {
    slug: "sample-handwritten-soup",
    title: "Sample handwritten soup",
    category: "more",
    source: "pencil",
    handwriting_path: "sample-handwritten-soup.png",
  }),
  recipe("ramiya", {
    slug: "sample-overnight-oats",
    title: "Sample overnight oats with a rather long title that keeps on going",
    category: "more",
    tags: ["veg"],
    ingredients: [["", [["1", "c", "oats"], ["1", "c", "milk"]]]],
    steps: [["stir and chill overnight"]],
  }),
  recipe("jay", {
    slug: "sample-tacos",
    title: "Sample tacos",
    servings: 4,
    photo_path: "sample-tacos.jpg",
    tags: ["family-favorite"],
    times_cooked: 1,
    last_cooked_at: ago(50),
    ingredients: [["", [["1", "lb", "ground turkey"], ["8", "", "tortillas"]]]],
    steps: [["brown the turkey"], ["fill the tortillas"]],
  }),
  recipe("jay", {
    slug: "sample-pancakes",
    title: "Sample pancakes",
    category: "breakfast",
    servings: 2,
    ingredients: [["", [["1", "c", "flour"], ["1", "", "egg"]]]],
    steps: [["whisk"], ["fry in batches"]],
  }),
];

const bySlug = (slug) => recipes.find((r) => r.slug === slug);
const link = (slug) => {
  const r = bySlug(slug);
  return { id: r.id, slug: r.slug, title: r.title, photo_path: r.photo_path };
};

export const groceries = [
  ["2 lbs chicken thighs", false, "sample-lemon-chicken"],
  ["3 garlic cloves", false, "sample-lemon-chicken"],
  ["1/3 c lemon juice", true, "sample-lemon-chicken"],
  ["2 c chocolate chips", false, "sample-cookies"],
  ["1 dozen eggs", false, null],
  ["paper towels", true, null],
].map(([text, checked, slug], position) => ({
  id: id(),
  book: "ramiya",
  text,
  checked,
  position,
  recipe_id: slug ? bySlug(slug).id : null,
  recipes: slug ? link(slug) : null,
}));

export const meals = [
  [0, "sample-lemon-chicken", null, 6],
  [1, null, "leftovers", null],
  [3, "sample-roast-potatoes", null, null],
  [0, "sample-tacos", null, null],
].map(([offset, slug, note, servings], position) => ({
  id: id(),
  book: slug ? bySlug(slug).book : "ramiya",
  day: day(offset),
  recipe_id: slug ? bySlug(slug).id : null,
  note,
  servings,
  position,
}));

// Each book's categories (migration 006): Ramiya's are the original four; Jay's has one added in
// Settings ("Breakfast", with the pancakes in it) and its own order.
const defaults = [["mains", "Mains", "mustard"], ["sides", "Sides", "orange"], ["desserts", "Desserts", "pink"], ["more", "More Recipes", "blue"]];
export const categories = [
  ...defaults.map(([slug, name, color], position) => ({ id: id(), book: "ramiya", slug, name, color, position })),
  ...[["breakfast", "Breakfast", "mint"], ...defaults].map(([slug, name, color], position) => ({ id: id(), book: "jay", slug, name, color, position })),
];

// Earlier versions of the lemon chicken (migration 007), in the shape save-recipe keeps them.
function asData(r, changes) {
  return {
    id: r.id, book: r.book, slug: r.slug, title: r.title, servings: r.servings, prepMin: r.prep_min, cookMin: r.cook_min,
    category: r.category, tags: r.tags, notes: r.notes ?? "", source: r.source, originalFilePath: r.original_file_path,
    handwritingPath: r.handwriting_path, author: r.author ?? "", sourceName: r.source_name ?? "", sourceUrl: r.source_url ?? "",
    photoPath: r.photo_path, description: r.description ?? "", imported: r.imported,
    ingredientGroups: r.ingredient_groups.map((g) => ({ name: g.name, items: g.ingredients.map(({ quantity, unit, item }) => ({ quantity, unit, item })) })),
    stepGroups: r.step_groups.map((g) => ({ title: g.title, steps: g.steps.map((s) => s.text) })),
    ...changes,
  };
}
const chicken = recipes.find((r) => r.slug === "sample-lemon-chicken");
export const recipeVersions = [
  { id: "00000000-0000-4000-8000-00000000a001", seq: 2, recipe_id: chicken.id, book: "ramiya", saved_at: ago(2), data: asData(chicken, { tags: ["quick-easy"] }) },
  {
    id: "00000000-0000-4000-8000-00000000a002",
    seq: 1,
    recipe_id: chicken.id,
    book: "ramiya",
    saved_at: ago(9),
    data: asData(chicken, { tags: ["quick-easy"], notes: "", cookMin: 40, ingredientGroups: [{ name: "", items: [{ quantity: "2", unit: "lbs", item: "chicken thighs" }, { quantity: "1", unit: "", item: "lemon" }] }] }),
  },
];

export const tables = { recipes, grocery_items: groceries, meal_plan: meals, categories, recipe_versions: recipeVersions };
