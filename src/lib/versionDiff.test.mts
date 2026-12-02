import assert from "node:assert/strict";
import { test } from "node:test";
import { type RecipeData, describeChanges } from "./versionDiff.ts";

const base: RecipeData = {
  id: "00000000-0000-4000-8000-000000000001",
  title: "Sample pancakes",
  servings: 4,
  prepMin: 10,
  cookMin: 15,
  category: "mains",
  tags: ["quick"],
  notes: "",
  source: "typed",
  originalFilePath: null,
  handwritingPath: null,
  author: "",
  sourceName: "",
  sourceUrl: "",
  photoPath: null,
  description: "",
  imported: false,
  ingredientGroups: [{ name: "", items: [{ quantity: "1", unit: "c", item: "flour" }] }],
  stepGroups: [{ title: "", steps: ["Mix."] }],
};

test("nothing changed", () => {
  assert.deepEqual(describeChanges(base, { ...base, tags: ["quick"] }), []);
});

test("names each kind of change", () => {
  const after: RecipeData = {
    ...base,
    title: "Sample fluffy pancakes",
    ingredientGroups: [{ name: "", items: [{ quantity: "2", unit: "c", item: "flour" }] }],
    notes: "Nov 30, 2026 — Used less sugar",
    cookMin: 20,
    photoPath: "x/y.jpg",
  };
  assert.deepEqual(describeChanges(base, after), ["Title", "Ingredients", "Notes", "Times", "Photo"]);
});

test("the favorite star is told apart from other tags", () => {
  assert.deepEqual(describeChanges(base, { ...base, tags: ["quick", "family-favorite"] }), ["Starred"]);
  assert.deepEqual(describeChanges({ ...base, tags: ["family-favorite"] }, base), ["Unstarred", "Tags"]);
});

test("blank and missing text count as the same", () => {
  assert.deepEqual(describeChanges(base, { ...base, notes: "  ", description: "" }), []);
});
