import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LocalTime from "@/components/LocalTime";
import RestoreVersion from "@/components/RestoreVersion";
import { BackIcon } from "@/components/Icons";
import { bookPath } from "@/lib/books";
import { bookParam } from "@/lib/bookParam";
import { recipePayload } from "@/lib/payload";
import { getRecipe } from "@/lib/recipes";
import { type RecipeData, describeChanges } from "@/lib/versionDiff";
import { listVersions } from "@/lib/versions";

// Always the latest list: every save adds one.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ book: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const recipe = await getRecipe(await bookParam(params), (await params).slug);
  return recipe ? { title: `Earlier versions of ${recipe.title}` } : {};
}

// A recipe's earlier versions (docs/DESIGN.md "Undo and earlier versions"): the copy kept before
// each of the last 5 saves, newest first, with what changed after it and Restore.
export default async function Versions({ params }: Props) {
  const book = await bookParam(params);
  const recipe = await getRecipe(book, (await params).slug);
  if (!recipe) notFound();
  const versions = await listVersions(book, recipe.id);
  const now = recipePayload(recipe) as unknown as RecipeData;
  const recipeHref = bookPath(book, `/recipe/${recipe.slug}`);

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 md:px-8 md:py-10">
      <Link href={recipeHref} className="-ml-2 inline-flex items-center gap-1 rounded-full py-2 pr-3 pl-2 text-body text-muted hover:bg-field hover:text-fg">
        <BackIcon className="size-5" />
        {recipe.title}
      </Link>
      <h1 className="mt-2 font-serif text-4xl leading-none md:text-5xl">Earlier Versions</h1>
      <p className="mt-3 text-body text-muted">
        Each save keeps the recipe as it was before, up to the last 5. Restoring one keeps today’s as an earlier version, so you can
        switch back.
      </p>

      {versions.length === 0 ? (
        <p className="mt-8 rounded-card bg-surface p-6 text-body text-muted shadow-card">
          No earlier versions yet. The next time this recipe is saved, the copy before it is kept here.
        </p>
      ) : (
        <ol className="mt-8 space-y-4">
          {versions.map((v, i) => {
            const changes = describeChanges(v.data, i === 0 ? now : versions[i - 1].data);
            return (
              <li key={v.id} className="rounded-card bg-surface p-5 shadow-card">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-semibold">
                      Until <LocalTime iso={v.savedAt} />
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      {changes.length ? `Changed after this: ${changes.join(", ")}` : "Saved again without visible changes"}
                    </p>
                  </div>
                  <RestoreVersion versionId={v.id} recipeId={recipe.id} />
                </div>
                <details className="group mt-3">
                  <summary className="cursor-pointer text-sm font-semibold text-accent">Show this version</summary>
                  <VersionBody data={v.data} />
                </details>
              </li>
            );
          })}
        </ol>
      )}
    </main>
  );
}

function VersionBody({ data }: { data: RecipeData }) {
  return (
    <div className="mt-3 space-y-4 border-t border-divider pt-4 text-body">
      <p className="font-hand text-2xl text-ink">{data.title}</p>
      {data.ingredientGroups.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-muted">Ingredients</h3>
          {data.ingredientGroups.map((g, gi) => (
            <ul key={gi} className="mt-1 list-disc pl-5">
              {g.name && <li className="list-none -ml-5 font-semibold">{g.name}</li>}
              {g.items.map((it, ii) => (
                <li key={ii}>{[it.quantity, it.unit, it.item].filter(Boolean).join(" ")}</li>
              ))}
            </ul>
          ))}
        </div>
      )}
      {data.stepGroups.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-muted">Directions</h3>
          {data.stepGroups.map((g, gi) => (
            <ol key={gi} className="mt-1 list-decimal pl-5">
              {g.title && <li className="list-none -ml-5 font-semibold">{g.title}</li>}
              {g.steps.map((s, si) => (
                <li key={si}>{s}</li>
              ))}
            </ol>
          ))}
        </div>
      )}
      {data.notes.trim() && (
        <div>
          <h3 className="text-sm font-semibold text-muted">Notes</h3>
          <p className="mt-1 whitespace-pre-line">{data.notes}</p>
        </div>
      )}
    </div>
  );
}
