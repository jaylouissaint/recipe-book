import Link from "next/link";
import { TAGS } from "@/lib/book";
import { siteName } from "@/lib/format";
import { publicFileUrl } from "@/lib/storage";
import type { Recipe } from "@/lib/types";
import CategoryLink from "./CategoryLink";
import CopyToBook from "./CopyToBook";
import CoverPhoto from "./CoverPhoto";
import EditOnly from "./EditOnly";
import { BackIcon, MenuIcon } from "./Icons";
import KitchenButtons, { MarkCooked } from "./kitchen/KitchenButtons";
import { ScaledIngredients, ScaleProvider, ServingsStat } from "./kitchen/Scale";
import RecipeNotes from "./RecipeNotes";
import RememberRecipe from "./RememberRecipe";
import ShareButton from "./ShareButton";
import SourceLine from "./SourceLine";
import { type BookId, bookPath } from "@/lib/books";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex-1 rounded-card bg-surface px-3 py-3 text-center shadow-card">
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</p>
      <p className="flex h-8 items-center justify-center font-hand text-xl text-ink tabular-nums">{value}</p>
    </div>
  );
}

// The reading view: the Deglaze recipe layout, with the recipe itself in handwriting on cream.
export default function RecipeView({ recipe, book }: { recipe: Recipe; book: BookId }) {
  const path = (p: string) => bookPath(book, p);
  const handwrittenOnly =
    Boolean(recipe.handwritingPath?.endsWith(".png")) && !recipe.ingredientGroups.length && !recipe.stepGroups.length;
  const tagLabels = TAGS.filter((t) => recipe.tags.includes(t.id)).map((t) => t.label);
  const stats = [
    recipe.prepMin != null && { label: "Prep", value: `${recipe.prepMin} min` },
    recipe.cookMin != null && { label: "Cook", value: `${recipe.cookMin} min` },
  ].filter((s): s is { label: string; value: string } => Boolean(s));

  return (
    <ScaleProvider base={recipe.servings}>
    <article className="mx-auto max-w-5xl px-4 pb-bar md:px-8">
      <header className="no-print sticky top-0 z-10 md:top-16 md:before:absolute md:before:inset-x-0 md:before:bottom-full md:before:h-16 md:before:bg-page md:before:content-[''] navside:md:top-0 navside:md:before:hidden -mx-4 flex items-center justify-between bg-page px-2 py-2 md:-mx-8 md:px-6 md:py-4 navside:md:py-2">
        <Link href={path("/library")} aria-label="Back to library" className="rounded-full p-2 hover:bg-field">
          <BackIcon />
        </Link>
        <div className="flex items-center">
          <ShareButton title={recipe.title} />
          <details className="relative">
            <summary aria-label="Recipe menu" className="list-none rounded-full p-2 hover:bg-field [&::-webkit-details-marker]:hidden">
              <MenuIcon />
            </summary>
            <div className="absolute right-0 z-20 mt-1 w-56 overflow-hidden rounded-card bg-surface py-1 shadow-card">
              <Link href={path(`/book#${recipe.slug}`)} className="block px-4 py-3 text-body hover:bg-field">
                Open in the Book
              </Link>
              {recipe.handwritingPath?.endsWith(".png") && (
                <a
                  href={publicFileUrl("handwriting", recipe.handwritingPath)}
                  target="_blank"
                  rel="noreferrer"
                  className="block px-4 py-3 text-body hover:bg-field"
                >
                  View Handwritten Page
                </a>
              )}
              {recipe.originalFilePath && (
                <a
                  href={publicFileUrl("originals", recipe.originalFilePath)}
                  target="_blank"
                  rel="noreferrer"
                  className="block px-4 py-3 text-body hover:bg-field"
                >
                  View the Original
                </a>
              )}
              <EditOnly>
                <Link href={path(`/recipe/${recipe.slug}/edit`)} className="block px-4 py-3 text-body hover:bg-field">
                  Edit Recipe
                </Link>
                <MarkCooked id={recipe.id} />
                <Link href={path(`/recipe/${recipe.slug}/versions`)} className="block px-4 py-3 text-body hover:bg-field">
                  Earlier Versions
                </Link>
              </EditOnly>
              <CopyToBook recipeId={recipe.id} />
            </div>
          </details>
        </div>
      </header>

      <CoverPhoto recipe={recipe} handwriting={!handwrittenOnly} className="mt-2 aspect-[16/9] max-h-72 w-full md:aspect-auto md:h-64" />

      <h1 className="mt-6 font-hand text-4xl leading-tight text-ink md:text-5xl">
        {recipe.title}
      </h1>

      {recipe.imported && (
        <p className="mt-3 inline-block rounded-inner bg-field px-4 py-2 text-sm text-fg">
          Check this import against the original before cooking.
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        {recipe.author && <span className="text-body text-muted">by {recipe.author}</span>}
        {recipe.sourceUrl ? (
          <a href={recipe.sourceUrl} target="_blank" rel="noreferrer" className="text-body text-muted underline underline-offset-4">
            from {recipe.sourceName || siteName(recipe.sourceUrl) || "the original"}
          </a>
        ) : (
          <SourceLine recipe={recipe} className="!text-body" />
        )}
        <CategoryLink slug={recipe.category} />
        {recipe.timesCooked > 0 && (
          <span className="text-body whitespace-nowrap text-muted tabular-nums">
            cooked {recipe.timesCooked} {recipe.timesCooked === 1 ? "time" : "times"}
          </span>
        )}
      </div>

      {recipe.description && <p className="mt-4 max-w-2xl font-hand text-xl leading-8 text-ink">{recipe.description}</p>}

      <div className="mt-6 flex max-w-md gap-3">
        <ServingsStat />
        {stats.map((s) => (
          <Stat key={s.label} {...s} />
        ))}
      </div>

      {tagLabels.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Tags">
          {tagLabels.map((t) => (
            <li key={t} className="rounded-full bg-field px-3 py-1 text-sm text-fg">
              {t}
            </li>
          ))}
        </ul>
      )}

      <RecipeNotes recipe={recipe} />

      {handwrittenOnly ? (
        // Written on the page with the Pencil: the page itself is the recipe.
        <section aria-label="Handwritten page" className="mt-8 border-t border-divider pt-6">
          {/* eslint-disable-next-line @next/next/no-img-element -- a Supabase public URL, shown as is */}
          <img
            src={publicFileUrl("handwriting", recipe.handwritingPath!)}
            alt={`${recipe.title}, written by hand`}
            className="w-full max-w-3xl rounded-small shadow-paper"
          />
        </section>
      ) : (
        <div className="mt-8 grid gap-x-12 gap-y-8 border-t border-divider pt-6 lg:grid-cols-[2fr_3fr]">
          {/* Side by side from 1024px (iPad sideways, desktop): the ingredients stay pinned beside the
              steps, scrolling on their own if they're longer than the screen (2026-11-29). */}
          <section
            aria-labelledby="ingredients"
            className="lg:sticky lg:top-36 lg:max-h-[calc(100dvh-var(--spacing-bar)-9rem)] navside:lg:top-20 navside:lg:max-h-[calc(100dvh-var(--spacing-bar)-5rem)] lg:self-start lg:overflow-y-auto lg:overscroll-contain"
          >
            <h2 id="ingredients" className="text-2xl font-medium">
              Ingredients
            </h2>
            <ScaledIngredients groups={recipe.ingredientGroups} />
          </section>

          <section aria-labelledby="directions">
            <h2 id="directions" className="text-2xl font-medium">
              Directions
            </h2>
            <ol className="mt-4 space-y-6">
              {recipe.stepGroups.map((g, i) => (
                <li key={i} className="flex gap-4">
                  <span className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-white tabular-nums">
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-hand text-xl leading-8 text-ink">{g.title}</p>
                    {g.steps.length > 0 && (
                      <ul className="mt-1 space-y-1">
                        {g.steps.map((s, j) => (
                          <li key={j} className="-indent-4 pl-4 font-hand text-lg leading-7 text-ink">
                            <span aria-hidden>– </span>
                            {s}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}

      {handwrittenOnly ? <TypeTheLines href={path(`/recipe/${recipe.slug}/edit?lines=1`)} /> : <KitchenButtons recipe={recipe} />}
      <RememberRecipe slug={recipe.slug} title={recipe.title} />
    </article>
    </ScaleProvider>
  );
}

// In place of Add to Groceries and Start Cooking on a recipe written only on the Pencil page:
// those need typed lines, so offer to type them (beside the handwritten page).
function TypeTheLines({ href }: { href: string }) {
  return (
    <div className="no-print fixed inset-x-0 bottom-0 z-10 border-t border-divider bg-surface/95 px-4 navside:md:left-60 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
      <div className="mx-auto flex max-w-xl flex-wrap items-center gap-x-4 gap-y-2">
        <p className="min-w-0 flex-1 text-sm text-muted">Type the lines to scale it, add it to Groceries and use Start Cooking.</p>
        <EditOnly>
          <Link
            href={href}
            className="btn btn-primary btn-bar"
          >
            Type the Lines
          </Link>
        </EditOnly>
      </div>
    </div>
  );
}
