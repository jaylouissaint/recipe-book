# Handoff: Recipe Book

Status as of 2026-10-28, for picking up the work in a new Claude Code session.

## What this is
A personal recipe book styled after Louis's handwritten spiral recipe book (reference photo: `docs/reference/recipe-book-page.jpg`). It is a **website**, used on the iPad from the Home Screen (Scribble and Apple Pencil page mode work in Safari). A native iPad app was prototyped and dropped (2026-10-29).
- **Design (look and screens, both): `docs/DESIGN.md`** (modeled on the Deglaze app, 2026-10-27). Website plan and build order: `docs/PLAN.md`.
- Specs: `Specification Documentation/Recipe_Book_Functional_Specification.docx` and `Recipe_Book_Technical_Specification.docx` (v1.1).

## Where things live
| What | Where |
|---|---|
| Live website | https://ramiyas-recipes.vercel.app (Vercel project `ramiyas-recipes`, deploys from `main`) |
| GitHub | https://github.com/jaylouissaint/recipe-book (public) |
| Supabase project | ref `trdlqlulpfwsfhqnfqfu` (https://trdlqlulpfwsfhqnfqfu.supabase.co) |
| Website env vars | `.env.local` (git-ignored) and Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (read-only) |
| Write key | Supabase secret `WRITE_KEY` and Louis's password manager (also in `.env.local` as `WRITE_KEY`, which is git-ignored and not read by the website). Never in the repo or chat. **Never rename it to `NEXT_PUBLIC_WRITE_KEY`:** anything starting with `NEXT_PUBLIC_` is built into the page and visible to everyone |
| GitHub Actions secrets | `SUPABASE_URL`, `SUPABASE_ANON_KEY` (for the keep-awake workflow) |

## How to use the website
**Settings → Unlock editing**
- Paste your write key once per browser. It's kept in a secure cookie that page scripts can't read, and only the website's server sends it on.
- Locked browsers see no + button and no Edit.

## Deploying
**`npm run deploy`** (2026-12-01, `scripts/deploy.mjs`) puts a change live in the right order, so the website never runs ahead of Supabase:
1. **Database:** asks `schema_version()`. If it's older than the website needs (`NEEDED_DATABASE` in `src/lib/serverStatus.ts`), it lists the migration files to run in the SQL Editor and stops. It can't run them itself; that would need the database password in the project.
2. **save-recipe:** deploys it, then checks that it answers with `FUNCTION_VERSION` (a GET with no key returns `{ version }`).
3. **Website:** if everything is committed, it asks before `git push` (Vercel deploys from GitHub).

When a migration or a function change adds something the website relies on, raise `FUNCTION_VERSION` in save-recipe, `schema_version()` in the migration, and `NEEDED_*` in `serverStatus.ts` together. Unlocked devices show "The server needs an update" when either is behind (checked at most every 5 minutes). `npm run deploy:functions` still deploys only the function.

## Backups
- **Weekly:** `.github/workflows/backup.yml` runs `scripts/backup.mjs` on Sundays (09:23 UTC) with the public read key (secrets SUPABASE_URL and SUPABASE_ANON_KEY, already set for keep-awake). It saves every recipe (deleted ones too), earlier versions, categories, groceries, the week plan and every photo, original and handwritten page. Each run keeps it as a download for 90 days: GitHub → **Actions → Weekly backup →** a run → **Artifacts**. **Run workflow** makes one now. The repository is public, so anyone signed in to GitHub could download it; it holds only what the public key can already read. It's stored only on GitHub (not in the repository, not on the Mac), about 13 at a time; GitHub pauses scheduled workflows after 60 days with no repository activity, and an expired backup can't be recovered.
- **Putting one back:** unzip the download, then `npm run restore -- <folder> --book ramiya` (or `jay`). It asks for that book's write key. It adds back the categories and recipes the book doesn't have, with the same address, times cooked and dates, and uploads a photo again if its file is gone. `--overwrite` also replaces recipes the book already has (today's copy goes under Earlier Versions); `--dry-run` only says what it would do. Groceries and the week plan aren't put back. Needs migration 007 and save-recipe version 7.
- **Recent problems:** save-recipe records failed saves (never the key), the last 50 per book, shown in Account → Recent Problems on an unlocked device. Failures that never reached it (no connection, the function down) are in Vercel → the project → Logs.

## Running a database migration
Migrations live in `supabase/migrations/` and are run by hand, once each, in order (000, 001, …).

**To run one**
1. Open the migration file in VS Code (for example `supabase/migrations/001_redesign_fields_and_groceries.sql`), then select all (Cmd+A) and copy (Cmd+C).
2. In Supabase, open the project → **SQL Editor** → **New query**.
3. Paste it and click **Run**. You should see "Success. No rows returned".

**After migration 002 (2026-10-29), also redeploy the save function:** `npm run deploy:functions`. Then Home's "This week" shows the days instead of "needs a one-time database update", and Table Editor lists **meal_plan**.

**Migration 004 (two books), in this order:** (1) run `004_books.sql` in the SQL Editor (safe before anything else: the deployed site and save function keep working and everything stays Ramiya's); (2) `npm run setup:jay-key` (makes Jay's key, shows it once for the password manager, sets `WRITE_KEY_JAY` and redeploys save-recipe); (3) commit and push the website. Then in Settings switch to Jay and unlock with Jay's key. Supabase → Table Editor → recipes shows a **book** column.

**After migration 003 (live updates):** nothing to redeploy. Supabase → **Database → Publications → supabase_realtime** lists recipes, grocery_items and meal_plan. Then a change on one device shows on another open one within a second or two.

**How to tell it worked (migration 001)**
- **Table Editor** (left sidebar) lists **grocery_items** under the existing tables.
- In the **recipes** table, scrolling right shows the new columns: author, source_name, source_url, photo_path, description, times_cooked, imported.
- **Storage** shows a third bucket, **photos**.
- Or ask Claude to check the live database; it can tell from the public key whether the new column and table exist.

Run each migration only once. A second run stops with an error like "column author already exists" and changes nothing, so it's harmless, but it means the migration was already done. To undo one, run its `_rollback.sql` file the same way (back up first).

**Migration history**
- 000_initial_schema: run 2026-10-24.
- 001_redesign_fields_and_groceries: run 2026-10-28 (save-recipe redeployed as version 2 the same day).
- 003_live_updates: written 2026-10-29 (adds three tables to Realtime); check it was run.
- 004_books: run 2026-10-30, with `WRITE_KEY_JAY` set and save-recipe redeployed; both books in use.
- 005_last_cooked: run 2026-10-30 (when each recipe was last cooked).
- 002_meal_plan: run 2026-10-29, with save-recipe redeployed (gains `plan-add` and `plan-remove`). Checked: the table reads with the public key, and Home's week is in use.
- 006_categories: run 2026-11-30.
- 007_undo_and_versions: run 2026-12-01.

## Decisions (don't reopen these)
- **Website only** (2026-10-29; a native iPad app was planned on 2026-10-24). The app was prototyped in the iPad Simulator (reading, writing with Scribble and PencilKit, the flip-through book) and dropped: the website on the iPad Home Screen, with Scribble and Pencil page mode, does what's needed. Its code is in git history: `git show bff8a2e:ios/` (the last commit with `ios/`).
- **Redesign after the Deglaze app** (2026-10-27, DESIGN.md): light only (white/cream, no dark mode), Deglaze green accent `#1F4D3D`, Home = book shelf, recipe view in the video's layout with titles and ingredients in handwriting on cream, writing page = the book page from the photo, Groceries = one simple list.
- **The website adds recipes too** (2026-10-27; it was going to be read-only): Save from the web, Add from photos, Enter your own, and Apple Pencil page mode.
- **No login for now** (deferred 2026-10-20; on the docket). Everyone can read; only the owner's devices save, by sending the write key (`x-write-key`) to the `save-recipe` Edge Function. On the website the key is entered once per device and kept in an httpOnly cookie; writes go through the website's server. Login will replace the write key.
- **Less AI:** web import reads published schema.org recipe data; text from photos comes from the iPad's Live Text (copied and pasted); simple rules sort text; always reviewed before saving.
- **No AI transcription service.** Handwriting becomes text only on the iPad (Scribble, Live Text) or by typing; Pencil page mode keeps the writing as a picture.
- Website stack: Next.js 15.5.28 (App Router, TypeScript), React 19.1.10, Tailwind 4, Supabase, Vercel.
- Supabase GitHub integration: not connected, on purpose. Migrations are run by hand in the SQL Editor, each with a rollback script.
- Fonts: Patrick Hand (content), Montserrat (labels), Zilla Slab (the "recipe:" label). A custom handwriting font may replace Patrick Hand later.
- TypeScript stays (Louis asked about JS on 2026-10-20 and chose to keep TS).

## Working preferences
- Once a plan is approved, make edits without checking in on each one.
- Stay inside the project folder.
- **Never commit or push.** Louis does that.
- **Safari on iPad first** (Louis, 2026-10-29): design and check for iPad Safari before Chrome. Checks run in **WebKit** with Playwright (`webkit` with the "iPad Pro 11" and "iPad Pro 11 landscape" profiles) against a production build of a copy of the project (scratchpad `buildcopy`, port 3123), plus headless Chrome where WebKit can't (service workers). Real Pencil, Scribble and keyboard behavior still need Louis's check.
- **Never run `next build` in the project while Louis's `npm run dev` is up**: build the copy instead.
- Give commands without `<placeholder>` brackets: zsh treats `<` and `>` as redirection, which has broken pasted commands several times. Use real values, or `paste-here` style words.

## Done
- **Milestone 2 (2026-10-20):** design tokens and fonts; components `Spiral`, `SideTabs`, `StatBox`, `TagRow`, `Stickers`, `RecipePage`, `Cover`, `RecipeCard`; cover, category and recipe pages matching the photo.
- **Step 1, shared backend (2026-10-27):**
  - `supabase/migrations/000_initial_schema.sql` (+ rollback), run by Louis 2026-10-24. Tested beforehand in PGlite, including permissions and the rollback.
  - `supabase/functions/save-recipe` deployed (actions: save, delete, upload-url) with `verify_jwt = false`.
  - The website reads from Supabase (`src/lib/supabase.ts`, `src/lib/recipes.ts`); recipe pages live at `/recipe/[slug]`; pages refresh every 60 seconds.
  - `.github/workflows/keep-supabase-awake.yml` runs Mondays and Thursdays (first run green).
  - `scripts/setup-supabase.sh` (`npm run setup:supabase`) and `scripts/check-setup.sh` (`npm run check:setup <site url>`): all checks pass against the live site.
- **Security (2026-10-27):** Next 15.5.4 → 15.5.28 and React → 19.1.10, because Vercel blocked the first deploy over React2Shell (CVE-2025-55182). Two `postcss` advisories bundled in Next remain; they're build-time only and need Next 16 to fix; Louis decided 2026-11-30 not to upgrade, so they stay.

- **Website R1 (2026-10-28, deployed):** light-only tokens, Instrument Serif / Figtree fonts, `AppNav` (sidebar at `lg`, bottom tab bar below; hidden on recipe pages on phones), Home shelf (`/`), Library (`/library`, client-side search + category/tag filters), recipe view (`/recipe/[slug]`), the book page moved to `/recipe/[slug]/book`, placeholder Groceries and Settings pages. `Cover`/`RecipeCard` removed. Recipes have no photos yet, so `Thumb` shows a ruled placeholder with the initial. Add to Groceries / Start Cooking are disabled until R4.

- **Website R2 (2026-10-28, deployed with migration 001):**
  - `supabase/migrations/001_redesign_fields_and_groceries.sql` (+ rollback), tested in PGlite: author, source_name, source_url, photo_path, description, times_cooked, imported; `grocery_items`; `record_cooked`, `add_groceries`, `set_grocery_checked`, `clear_groceries` (service role only); `photos` bucket. **Louis must run it in the SQL Editor**, then `npm run deploy:functions`.
  - `save-recipe` gained actions `check`, `cooked`, `groceries-add`, `grocery-check`, `groceries-clear` and the `photos` bucket.
  - Website write path: `src/lib/write.ts` (httpOnly `rb_write_key` cookie + readable `rb_unlocked` flag), server actions in `src/app/actions.ts`, `EditOnly`/`useUnlocked`, Settings → Unlock editing.
  - Writing page `RecipeEditor` at `/new` and `/recipe/[slug]/edit`: one field per ruled line, section names, ▷ / – directions (leading "-" or tap the marker; Tab/Shift+Tab), editable stat box, tag circles, category tabs, photo upload (signed URL, supabase-js loaded on demand), drafts in localStorage, Delete.
  - Parser `src/lib/parse.ts` with `npm test` (node:test) against `shared/fixtures/ingredient-lines.json`.
  - Recipe view shows photo, by/from, description, "Check this import"; Library cards show author and times cooked; green + and Add sheet.
  - Cover photo: set when writing a recipe (Add a photo), or later straight from the recipe view (`CoverPhoto`: "Add a cover photo" / "Change cover" on unlocked devices; uploads, then re-saves the recipe with `photoPath`, keeping the "Check this import" flag). Shared upload code in `src/lib/uploadPhoto.ts`.
  - Not yet tested against the live database (saving, photo upload): do that after the migration and redeploy.
  - `src/lib/recipes.ts` selects `*`, so the site works before and after migration 001.

- **Book view (2026-10-28, deployed):** `/book` with the List | Book `ViewToggle` (on the Library since 2026-10-29); `src/components/book/BookView.tsx` (measures every block in a hidden copy styled like a page, packs fixed-size pages with `pack()` in `src/lib/bookLayout.ts`, single page or two-page spread, WAAPI page-turn, swipe/arrows/buttons, category tabs, contents, `#slug` deep links) and `BookBlocks.tsx` (em/`--line` sized blocks). Long single ingredient groups now split across both columns. The spiral is a repeating background, so the rings always reach the bottom (writing page too). Removed: `/recipe/[slug]/book`, `RecipePage`, `StatBox`, `TagRow`, `SideTabs`. Tests: `src/lib/bookLayout.test.mts`. Checked in headless Chrome at desktop, iPad portrait and phone with test recipes (a long stew and a short cake, added only in a build copy): no clipped blocks on any page.

- **R3, bringing recipes in (2026-10-28, deployed):**
  - **Save from the web** (`/new/web`, also `/new/web?url=…`): server action `importFromWeb` in `src/app/actions.ts` checks the write key (unlocked devices only), fetches the page with `src/lib/safeFetch.ts` and reads its schema.org JSON-LD with `recipeFromHtml` in `src/lib/schemaRecipe.ts` (`@graph`, HowToSection/HowToStep, ISO times, entities, yield, category and tag guesses), falling back to og: meta tags. The result opens in the writing page. The site's photo is copied into the photos bucket only on Save (`copyWebPhoto`).
  - **Address guard:** `safeFetch` allows only http/https on ports 80/443, resolves the host and refuses private, loopback, link-local and metadata addresses at every redirect (max 5), with a 12 s timeout and size caps (5 MB pages, 10 MB photos). It identifies itself honestly as RamiyasRecipes (no browser disguise). Sites that refuse it (Allrecipes and Simply Recipes answered 403 in testing; BBC Good Food worked) get "paste it in instead": the writing page opens with the link and the Paste text box.
  - **Add from photos** (`/new/photo`): pick a photo or PDF (up to 20 MB). It sits beside the writing page (sticky on wide screens, above it on narrow ones) with a **Paste text** box for Live Text. On Save the file uploads to the `originals` bucket as the recipe's original (`source: "upload"`). The recipe menu gains "View the original", and thumbnails fall back to an original JPG/PNG when there's no cover photo.
  - **Paste parser** `parseRecipeText` in `src/lib/pasteText.ts`: headings, the book page's stat box and tag lines, "recipe:" titles that wrap, section names (colon, "For the …", ALL CAPS, or a short line on its own before amounts), ▷/numbered steps with "-" sub-steps and wrapped lines joined. Shared fixtures in `shared/fixtures/pasted-recipes.json` (the first one is a guess at Live Text's output for the sweet chili chicken photo; replace it with real Live Text output when Louis has it). "Paste a recipe's text" is also on Enter your own.
  - Imports save with `imported: true` ("Check this import") until edited and saved again.
  - Also fixed: "1 ½ cups" now reads as 1 ½ (added to the shared ingredient fixtures); the writing page's category tabs no longer make phones scroll sideways.
  - Tested in a build copy with headless Chrome: the guard refusals, a BBC Good Food import (16 ingredients, 11 steps, stats, photo), the blocked-site fallback, and the photo flow with the pasted sweet chili chicken text (title, stats, 2 sections with 14 ingredients, 4 steps with sub-steps). **Saving an import was not tested against the live database**; check that on localhost.

- **R4, in the kitchen (2026-10-28, deployed):**
  - **Serving scaler:** `src/components/kitchen/Scale.tsx` (`ScaleProvider` around the recipe view, `ServingsStat`, `ScaledIngredients`); the maths in `src/lib/scale.ts` (reads "1 1/2", "½", "2-3"; writes kitchen fractions down to 1/8, including 1/6).
  - **Groceries:** `/groceries` (dynamic) with `src/components/kitchen/GroceryList.tsx`; read with `listGroceries()` in `src/lib/groceries.ts`; writes through new server actions `addGroceries`, `checkGrocery`, `clearGroceries` (changes show at once and roll back if a save fails). "Add to Groceries" on a recipe is a sheet in `KitchenButtons.tsx`.
  - **Start Cooking:** `/recipe/[slug]/cook?scale=…` with `CookMode.tsx` (gather page, steps, swipe/arrows, Wake Lock); step ingredients from `ingredientsForStep()` in `src/lib/cook.ts`. The end page, and "Mark as cooked" in the recipe menu, call the new `recordCooked` action. The recipe view shows "cooked N times".
  - Tests: `scale.test.mts`, `cook.test.mts` (27 in all). Checked in headless Chrome at desktop and phone size with only the unlocked-display cookie (no write key, so nothing was written live): scaling, the sheet, cooking steps, the end page, the groceries page and the "locked" messages. **Adding, checking and clearing groceries and recording a cook were not tried against the live database**; check them on localhost.

- **Website: Pencil page mode (2026-10-29, deployed):** the writing page has **Write on the lines | Write on the page**. Page mode (`src/components/PencilPage.tsx`) is a ruled canvas for the Apple Pencil (pressure-sensitive pen, stroke eraser, Undo, Clear page, "Draw with finger"); Safari reports the Pencil as a "stylus" touch, so only it is stopped from scrolling and fingers still scroll. The title, stats, tags, category and photo stay as fields above it (Scribble works there). The writing is **not read into text** (Louis's choice: no AI transcription service, and Safari can't use Apple's on-device recognition): on Save it becomes a PNG in the `handwriting` bucket (`source: "pencil"`), cut off a couple of lines below the writing. Unsaved strokes are kept in the browser beside the draft. Editing a Pencil recipe draws new ink over the saved page ("Clear page" starts over). A recipe with a handwritten page and no lines shows the page on its recipe view (and hides Add to Groceries / Start Cooking) and in the book view. Tests: 28 pass (one new book-layout case); checked in headless Chrome at desktop and iPad size (drawing with the mouse, undo, eraser, draft restored after reload, Save making the image then stopping at the locked upload, no sideways scroll). Also fixed: the selected category tab made the writing page scroll 2px sideways at iPad width. **Not tested:** the real Apple Pencil (Louis, on the iPad), and saving live.

- **iPad app dropped (2026-10-29, Louis):** the app (Phases 1–3 and the flip-through book, built in the Simulator) was removed from the repo; the website does everything on the iPad. Code: `git show bff8a2e:ios/`. Louis undoes the Xcode/SideStore setup on his devices.

- **Website tweaks (2026-10-29, deployed):**
  - **Home Screen:** whisk-and-wooden-spoon icon (`src/app/icon.svg`, `src/app/apple-icon.png`, `public/icon-192.png`/`icon-512.png`), `src/app/manifest.ts`, and `appleWebApp.title` "Ramiya’s Recipes" in `layout.tsx`, so the iPad no longer guesses the name from the page title. Remove the old shortcut and add it again to pick these up.
  - **List | Book** toggle moved from Home to the Library (`ViewToggle`); `/book` is titled "My Recipes" and lights up the Library tab.
  - **Cover photo** shown whole (`CoverPhoto`, `pictureUrl()` in `Thumb.tsx`), not cropped to a fixed box.
  - **Tags** trimmed to Quick & Easy, Slow Cooker, One Pot/Pan, Air Fryer, Veg (`TAGS` in `src/lib/book.ts`; removed ids stay in the database, unseen). The paste parser still skips all the book's printed labels (`BOOK_TAG_LABELS`).
  - **Favorites:** a star in the top right corner of each Library card (`FavoriteStar.tsx`, outside the card's link; saves the whole recipe with the `family-favorite` tag toggled; no database change). It was by the recipe view's title first; Louis moved it. Home's row is now "Favorites".
  - **Book cover** is now the icon: the wooden spoon and whisk on cream ruled paper (`SpoonAndWhisk` in `Stickers.tsx`), no longer plain raspberry.
  - **Writing page:** "Add a photo" moved to the page's top right; page mode has "+ Add a page" (each page its own canvas; saved as one tall PNG, scaled down past 16 megapixels for Safari).
  - **Safari first (Louis, 2026-10-29):** the iPad's Safari is the target. Checks now run in **WebKit** (Playwright 1.55, WebKit 26, iPad Pro 11" profile, portrait and landscape) from the scratchpad, not only Chrome. Safari fixes: Enter moves to the next line straight away (iPad Safari only keeps the keyboard up for focus moved during the key press), and the Pencil page turns off Safari's text selection and callout.
  - Tested in WebKit as an iPad and in headless Chrome (every page; the book turning; typing and Enter on the lines; drawing on two pages; Save stopping at the locked upload; no sideways scroll; no errors). 28 tests pass. **Not tested live:** the star saving, the icon and name on the real iPad.

- **Home rebuilt as the kitchen (2026-10-29, deployed; migration 002 run and save-recipe redeployed the same day; the week plan is in use; built fresh on every visit until 2026-10-30, now cached and refreshed on changes):**
  - **Pick up where you left off** (`src/components/home/PickUp.tsx`, `src/lib/remember.ts`): Start Cooking remembers its page in the browser (`CookMode` writes it, `?step=` reopens it); recipe pages remember being opened (`RememberRecipe`). **Surprise me** opens a random recipe.
  - **This week** (`src/components/home/WeekPlan.tsx`, `src/lib/plan.ts`): migration `002_meal_plan.sql` (+ rollback; tested in PGlite: rules, permissions, cleanup of days over a month old, rollback), save-recipe actions `plan-add` / `plan-remove`, server actions `addMeal` / `removeMeal`. Until 002 is run, Home says the update is needed. **Add the week to Groceries** uses the grocery sheet, now its own component (`kitchen/GrocerySheet.tsx`, also used by the recipe's Add to Groceries) with one section per recipe.
  - **Groceries at a glance** and **To finish** (handwritten-only recipes) on Home (cached since 2026-10-30, refreshed on every change). Home no longer has the category shelves, Favorites or Recently added (`Shelf.tsx` removed).
  - **Library filters:** category tabs and ★ Favorites above the list; `/library?category=…` / `?favorites=1`; `/category/[slug]` redirects there; "in Mains" on a recipe links there.
  - **Handwritten-only recipes:** the recipe view shows "Type the lines" in place of Add to Groceries / Start Cooking; `/recipe/[slug]/edit?lines=1` opens the lines with the handwritten page beside them (`HandwrittenPanel` in `RecipeEditor.tsx`, with Paste text for Live Text).
  - Also fixed: the writing page's title squeezed into a narrow column beside a photo or handwritten page (title and stat box now wrap), and the category tabs made that two-column layout scroll sideways.
  - Tested in WebKit as an iPad, portrait and landscape: Home's sections, last opened, continue cooking at step 2 with the scale kept, Surprise me, Library filters from a link, the week with sample meals (scratch-only test page; the live table doesn't exist yet), the week's grocery sheet (29 items in 2 sections), the add-a-meal sheet reaching the locked server, Type the lines. 28 tests pass. **Not tested live:** adding and removing meals and adding the week to Groceries (needs 002, the redeploy and the write key).

- **Offline, live updates and photo paste rules (2026-10-29, built, not yet deployed; needs migration 003):**
  - **Paste rules for handwritten cards** (`src/lib/pasteText.ts`), tuned on Louis's salted maple banana bread card, both as iPad Live Text copied it and as Apple's text recognition reads the photo (two new cases in `shared/fixtures/pasted-recipes.json`): lines Live Text runs together are split before a clear cooking verb (`splitRunTogether`; not after "&"/"and"/"then", not "heavy cream" or "low heat"); a word cut across two lines is joined; without headings, a line with no amount stays an ingredient when another amount follows within two lines or it reads like one, and a line that starts like a step starts the steps (`STEP_START`); misreads tidied (stray capitals, "BRead", "0z"/"20z", "6q", "?" for "&"); unitless "1709"/"3400"/"69" read as grams in a recipe measured in grams (`fixMisreadGrams`). The card now gives 10 ingredients and 5 steps; Live Text dropped "72g white sugar" and garbled the bake step, which is left for review. The tag labels printed in the book (`BOOK_TAG_LABELS`) are still skipped.
  - **Offline** (`public/sw.js`, `src/components/Offline.tsx`, production only): pages opened are saved and shown with no signal (an offline note at the top; an unopened page gets an offline page); the site's files and recipe pictures are saved (pictures fetched with CORS, up to 300). **Grocery check-offs** made offline are kept in the browser (`rb-grocery-pending`) and sent when back online. Tested in Chrome with the server stopped (WebKit test tools can't run service workers).
  - **Live updates** (`src/components/LiveUpdates.tsx`, migration `003_live_updates.sql` + rollback, tested in PGlite): every open page listens to Supabase Realtime for changes to recipes, the grocery list and the week, and refreshes within about a second; it also refreshes when brought back to the front or when the connection returns. Checked in WebKit: the Realtime connection opens on every page, and coming back refreshes.
  - **Full-screen Home Screen app** (Louis, 2026-10-29): `display: "standalone"` in `src/app/manifest.ts` and `appleWebApp.capable` in `layout.tsx`; the writing page's Cancel falls back to the recipe or the Library when there's no history. The app has its own storage, so unlock editing once inside it. Remove the old shortcut and add it again.
  - **Menu as a top capsule, or at the side** (Louis, 2026-10-29): on iPad and wider, `AppNav` shows a floating capsule at the top centre (like iPadOS's tab bar), with a sidebar button that moves the menu to a left sidebar and back. The choice is kept in localStorage (`rb-nav`) and applied before drawing by a script in `layout.tsx` (`data-nav="side"` on `<html>`; Tailwind variant `navside:` in `globals.css`). Phones keep the bottom tab bar.
  - **Quicker tab switches:** the tapped tab lights up at once. Home and Groceries are cached pages again (`revalidate = 60`, like the Library), so the site loads them ahead and switching is instant (30–65 ms in WebKit, from about 0.6 s live, 1.7 s when the server was asleep). Every change refreshes them straight away (`refreshGroceries()` in `actions.ts` for grocery changes, including check-offs; `revalidatePath("/")` for meals; recipe saves refresh every page), and live updates refresh other open devices. (A loading shell and a 30-second page cache were tried first and removed: the shell's flash made it feel slower.)
  - **Docs refreshed:** specifications v2.0 (website only), PLAN.md, DESIGN.md, README.md, this file.
  - 32 tests pass; lint and types clean; no errors or sideways scroll in WebKit (iPad portrait and landscape).

- **Two books: "Who's using this" (2026-10-30, built, not yet deployed; needs migration 004, Jay's key and a function redeploy):**
  - **Books** (`src/lib/books.ts`): Ramiya's at the site's own addresses, Jay's under `/jay` (Jay's Recipes). Every page lives once in `src/app/b/[book]/` (built for both books, so every page stays cached), and `src/middleware.ts` maps `/library` → `/b/ramiya/library` and `/jay/library` → `/b/jay/library`. Links use `useBook().path()` (client, `src/components/BookContext.tsx`) or `bookPath()` (server).
  - **Data:** migration `004_books.sql` (+ rollback; tested in PGlite) adds `book` to recipes, grocery_items and meal_plan (existing rows are Ramiya's); `save_recipe`, `add_groceries`, `clear_groceries` and `plan_add` take the book, defaulting to Ramiya's, so the deployed site keeps working until the new one is live. Reads filter by book. Slugs stay unique across both books (a second "banana bread" gets a short code).
  - **A write key per book:** save-recipe holds `WRITE_KEY` (Ramiya's) and `WRITE_KEY_JAY` (`npm run setup:jay-key`), works out the book from the key, puts new rows in it, and refuses changes to the other book's recipes, grocery items and meals ("That belongs to the other book."). The website keeps one key cookie per book (`rb_write_key`, `rb_write_key_jay`, with `rb_unlocked` / `rb_unlocked_jay`); every server action takes the book.
  - **Settings:** "Who's using this: Ramiya | Jay" (`BookSwitch`; remembered with the `rb_book` cookie, so the front page `/` opens Jay's book on that device) and an Unlock line per book (`UnlockForm book=…`; a key for the other book says so).
  - **Home Screen:** each book has its own manifest (`public/manifest.webmanifest`, `public/jay/manifest.webmanifest`), name and icon (Jay's: the geometric blue jay, `public/jay-icon.svg`, `jay-apple-icon.png`), so each of you can add your own shortcut. Icons moved from `src/app/` to `public/`.
  - Each book keeps its own "pick up where you left off" and new-recipe drafts in the browser (Ramiya's under the original names, so nothing saved is lost).

- **"Haven't made in a while" and copying between books (2026-10-30, built, not yet deployed; migration 005 for dates):**
  - **Haven't made in a while** on Home (`src/lib/lately.ts`, tested): favorites and recipes cooked before, not made in the last 3 weeks and not planned from today on, longest ago first, up to 8, as small cards ("last made 5 weeks ago", "made a while ago" for recipes cooked before dates were kept, "not made yet" for a favorite never cooked). Migration `005_last_cooked.sql` (+ rollback; tested in PGlite) adds `last_cooked_at`, set by `record_cooked` (Start Cooking's end, Mark as cooked). The site works before 005 too (no dates yet).
  - **Copy to the other book** (`CopyToBook` in the recipe menu, server action `copyRecipe`): shown only when the other book is unlocked on this device, because the copy is saved with that book's key. The copy is its own recipe (new id; photo, handwritten page and original shared in storage), starting with no times cooked and no favorite star. `recipePayload` moved to `src/lib/payload.ts`.
  - Checked in WebKit: the Home section with live data, the copy item hidden while the other book is locked and shown once unlocked, and a copy without the real key refused. 35 tests pass. **Not tried live:** a real copy (needs both keys on one device).

- **Home on iPhone (2026-10-30, built, not yet deployed):** Home went from 2.3 screens to about one on an iPhone 15 (742 px page for a 659 px screen; the last row tucks under the tab bar; an iPhone SE scrolls a little): "+ Groceries" instead of the big button, narrower day cards, short wide "Haven't made in a while" cards, a slim pick-up line, and one-row Groceries / To finish (`md:` classes keep iPad and desktop as they were). Also fixed: a recipe planned for today could show under "Haven't made in a while" in the evening (the server's day is UTC). Checked in WebKit (iPhone 15, iPhone SE, iPad Pro 11).

- **Ramiya's handwriting font and the phone tab bar (2026-10-30, built, not yet deployed):**
  - **Font:** `src/app/fonts/RamiyasHandwriting-Regular.ttf` (Louis made it; the `.otf` he added was the same file and was removed), loaded with `next/font/local` in `layout.tsx` and used for recipe content in **Ramiya's book only** (`.hand-ramiya` in `globals.css`, set by the book layout); Jay's book keeps Patrick Hand. The font has letters, digits and `& ! ? % # $ <`, but no `. , ( ) - / : '`, quotes, dashes or ▷, and its fractions are tiny, so it's limited to `U+0020-007E` and everything else falls back to Patrick Hand (no generated system-font stand-in: `adjustFontFallback: false`). Its lowercase is drawn small, thin and widely spaced, so it's shown at `size-adjust: 118%`, `letter-spacing: -0.03em`, with a light `-webkit-text-stroke`. **To update the font:** replace the `.ttf` with the same name; if the new version is drawn bigger or bolder, lower those three numbers.
  - **Phone tab bar:** at least 12 px below the labels (`max(0.75rem, safe area)`), and `viewportFit: "cover"` so iPhones report the home indicator; the page keeps clear of the notch with side padding on `body`.

- **Fixed: new recipes opened as "404 page not found" (2026-11-16, built, not yet deployed):** the book layout (`src/app/b/[book]/layout.tsx`) had `dynamicParams = false`, which applied to every page below it, so only recipes that existed at the last deploy had a page; anything saved since (in either book) 404'd after saving. Removed: recipes not built ahead are now made the first time they're opened, then cached. Unknown books and recipes still 404. Checked on a production build with one recipe left out of the prebuilt list: it opens (200), a made-up slug and `/b/nobody/…` still 404.

- **UI consistency, batches 1–4 (2026-11-24, built, not yet deployed; plan and audit in docs/UI_AUDIT.md):**
  - **Look check** (`npm run check:ui`, `scripts/check-ui/`):
    - Copies the site to the system temp folder (never touching `.next`, so it's safe while `npm run dev` runs) and builds it against a local stand-in for Supabase serving made-up recipes. No `.env` files are copied; the browser blocks every request that isn't local.
    - Opens 16 pages at 390, 768, 1024 and 1440px in the installed Chrome (`--webkit` adds Safari's engine after `npx playwright-core install webkit`) and saves screenshots to `.check-ui/` (git-ignored).
    - Fails on sideways scroll, text under 4.5:1, wrapped buttons and labels, stuck loading placeholders, error banners, console errors and outside requests. A panel scrolling sideways is a warning; the Home strips are meant to scroll (`data-scroll-row`).
    - `--self-test` proves every check on a planted broken page and a clean one.
    - Result: 341 failures before the batches (340 contrast, 1 sideways scroll in the book view on phones); 0 failures and 0 warnings after, in Chrome and WebKit.
  - **Tokens** (`globals.css`):
    - Colors, now including the sticker and wood colors. The Spiral is an SVG pattern and the Pencil canvas reads the CSS variables.
    - Corners 6 / 12 / 20 / 28 (Tailwind's own radius sizes are switched off), plus `text-body` (15px), `text-caps`, `shadow-paper`, `shadow-fab`, `pb-bar` and `pt-capsule`.
    - Off-scale spacing moved onto 4 / 8 / 12 / 16 / 24 / 32 / 48.
    - Contrast: muted grey `#6E6A64`, label grey `#717171`, mauve `#837180`, dark labels on the category tabs, full-strength ink instead of faded ink, readable placeholders, and checked groceries grey instead of faded.
    - The only literal color left is the browser theme color in `layout.tsx`.
  - **Icons and type:**
    - Close, Check, Minus, Chevron and Star join `Icons.tsx` and replace › × − + ✓ ★ →.
    - Tabular numbers; balanced headings and pretty paragraphs (in the base layer, so `truncate` still wins); day cards read "Thu, Nov 26".
    - Stat boxes are aligned; "Haven't made in a while" labels sit at the cards' bottoms; source lines stay on one line.
  - **Buttons and forms:**
    - `.btn` / `.btn-primary` / `.btn-secondary` / `.btn-bar` everywhere, with Title Case labels.
    - The Add a Meal and Add to Groceries sheets have Cancel and their main button at the top right. The note sits behind "+ Add Note"; the grocery field sits behind "+ Add Item". Both ask before discarding typed text.
    - The writing page shows "Unsaved changes", and its Cancel asks before discarding them (and clears the saved draft).
    - The Library has a Filters button with a count, removable chips, Clear All and "3 of 12 recipes".
    - Start Cooking lost the "Before you start" and "Step 1" eyebrows.
    - Paste text is 16px, so iPhones don't zoom in.
  - **Checks:** lint passed, 35 tests passed, the production build passed (in the look check's copy), and `npm run check:ui -- --webkit` passed (128 page views). Screenshots reviewed at 390, 1024 and 1440px.
  - **Not yet tried by hand:** the + Add Item and + Add Note flows and the Cancel prompts with real typing on the iPad.

- **UI consistency, batches 5–7 (2026-11-28, built, not yet deployed; docs/UI_AUDIT.md):**
  - **How to Use** (`src/app/b/[book]/help/page.tsx`, linked from Settings): the longer explanations moved here, with a table of contents. Save from the web, Add from photos and the writing page's page mode keep one line plus a "How it works" link. The directions hint, the Paste text hints, Home's To finish note, the Settings key note and the offline strip are each one line now.
  - **Feedback** (`src/components/Feedback.tsx`):
    - `Spinner`, `BusyLabel` and `useSaved`: buttons show a spinner with `aria-busy` while working, then "✓ Saved" for 2 seconds (Mark as Cooked, the cover photo).
    - `Notice` fades a success message after 5 seconds (Paste text's "Filled in…"); "No recipe found" stays.
    - The star's error now stays until the next tap.
    - `Skeleton` and `Loading` placeholders: `loading.tsx` for the recipe, Start Cooking, writing and book pages, plus the week strip, the pick-up card and the book view.
  - **Motion:** sheets rise in, and opened sections slide in. Under Reduce Motion everything stops, and a notice simply shows.
  - **Security headers** (`next.config.ts`, so `next start` and the look check serve exactly what Vercel sends; not in `next dev`):
    - The Content-Security-Policy allows scripts from the site plus Next's inline ones, connections to the site and the project's Supabase (https and wss, read from `NEXT_PUBLIC_SUPABASE_URL` at build), pictures from the site, Supabase and any https site (web import previews), and fonts from the site only.
    - It also allows the site's own service worker and blob: frames (PDF preview), and sets `frame-ancestors 'none'`.
    - `X-Frame-Options: DENY`, `nosniff`, `strict-origin-when-cross-origin`, and a Permissions-Policy turning off camera, microphone, location, payment and USB (screen wake lock stays on).
    - The look check now fails any page missing these headers.
  - **Checks:**
    - Lint passed, 35 tests passed, the production build passed, and `npm run check:ui -- --webkit` passed (136 page views, 0 failures, 0 warnings).
    - Seen in scratch tests on the production build with made-up data:
      - the spinner, "✓ Saved", and back to Mark as Cooked after 2 seconds;
      - the star's error still showing after 5 seconds, then gone on the next tap;
      - the week's placeholders.
    - Security, in Chrome and WebKit:
      - **Allowed:** a recipe-site photo, a blob frame, the service worker and Realtime.
      - **Blocked:** an outside script, an outside call, and another site framing the page.
  - **After deploying, try on the iPad:** Add a Cover Photo (taking a new photo from the picker), Start Cooking keeping the screen on, live updates, offline, and Save from the web showing the site's photo. Look in Safari for anything that stops loading.

- **2026-11-29: Library and recipe page ideas from other recipe apps** (not deployed):
  - **Library cards:** title first, then one line of facts with no icons ("Example Bakes · by … · Cooked 5×"); the star sits in a cream circle on the thumbnail's corner.
  - **Placeholders:** recipes without a picture show a large handwritten initial on the category's tab color (Library, Home, the week, the recipe cover).
  - **Collections:** the Library's category chips are now photo tiles (each one's newest recipe photo, else its tab color) with a count; Favorites too.
  - **Notes card:** on the recipe page, under the stats; "+ Add Note" saves a line dated today at the top of the notes field (no database change).
  - **Pinned ingredients:** from 1024px wide, the ingredients stay pinned beside the directions.
  - **Book stickers:** the whisk and the plate by DIRECTIONS were cut in half (each block is clipped to its lines). They now stand up into the empty line above, and are left off when DIRECTIONS starts a page.
  - **Look check:** `.nowrap` items are still checked inside `data-wrap="ok"` cards.
  - **Checks:** lint, the 35 tests, the build and `check:ui --webkit` (136 page views, 0 failures) passed. A scratch test on the build saw Add Note send "Nov 29, 2026 — Used less sugar" above the old note, then "Saved", and the ingredients stay at 80px from the top while the steps scrolled at 1180×820.

- **2026-11-30: categories you can edit** (not deployed; FR-LIB-003):
  - **Settings → Categories,** per book (unlocked): + Add Category (a name and one of 8 tested colors, up to 8), rename or recolor (pencil), drag a row's handle to reorder (the arrow keys work too), and delete after choosing where its recipes move.
  - **Data:** `supabase/migrations/006_categories.sql` (+ rollback) adds a `categories` table seeded with today's four for both books, drops the fixed-four rule on `recipes.category`, and adds `category_save` / `category_reorder` / `category_delete` (service role only) and Realtime.
  - **Save function:** save-recipe has `category-save`, `category-reorder` and `category-delete`, and refuses a recipe whose category isn't in its book.
  - **Fix (2026-11-30):** a dropped row keeps its new place while the order saves (it used to jump back until the server answered), and each change reloads the page once, not twice. If the deployed save-recipe is older than the site, the error now says to run `npm run deploy:functions` instead of "unknown action".
  - **Where the list is read:** the layout loads it (`src/lib/categories.ts`) into `BookContext`. The book (order, side tabs, contents), the Library collections, the writing page's tabs, "in Mains" and the placeholders all read it. Before 006 runs, every book has the original four, and Settings says the database update is needed.
  - **Deploy in this order:**
    1. Run `006_categories.sql` in the SQL Editor. **Done 2026-11-30.**
    2. `npm run deploy:functions`.
    3. Commit and push the website.
  - **Checks:** lint, the 35 tests, the build and `check:ui --webkit` passed: 152 page views, 0 failures (Jay's Library and Settings were added to the check, with a made-up "Breakfast" category). A scratch test against a pretend save-recipe sent the right requests for add, rename, a mouse drag, the arrow keys and delete-with-move. Not tested: the migration itself against a real database, and dragging with a finger on a real iPad.

- **2026-11-30: book menu at the top right (mockup Option B, `docs/mockups/b-*.png`)** (not deployed):
  - **Tabs:** Settings leaves the tabs, which are now Home, Library and Groceries.
  - **Top right:** **?** (How to Use) and a round badge with the book's initial (`BookMenu.tsx`). On iPad they sit in a pill beside the capsule; on phones in a row that scrolls with the page; in sidebar mode at the bottom of the sidebar.
  - **The badge's menu:** Switch to the other book, Account, Settings and How to Use.
  - **New `/account` page:** Who's using this and Editing (the write keys). `/settings` now holds Categories. "Unlock in Settings" links and messages now say Account.
  - **Recipe page on iPad:** its sticky header stops under the pill, and the pinned ingredients moved down to match.
  - **Checks:** lint, the 35 tests, the build and `check:ui --webkit` (168 page views with /account added, 0 failures) passed. A scratch test saw the menu open on iPad, phone and sidebar, Escape close it, Account open, and Switch to Jay's Recipes land on /jay with a "J" badge.

- **2026-12-01: backups, deploy order, undo and earlier versions** (migration 007 run 2026-12-01; save-recipe and the site not yet deployed):
  - **Backups:** weekly GitHub Action and `npm run restore` (see "Backups").
  - **Deploy order:** `npm run deploy`, version numbers, and the notice on unlocked devices (see "Deploying").
  - **Earlier versions:** every save through save-recipe first keeps the recipe as it was (`recipe_versions`, the last 5, skipped when nothing changed). A recipe's menu → **Earlier Versions** (unlocked) lists them, newest first, with what changed after each ("Ingredients, Notes", "Starred") and **Show this version**. **Restore** puts one back, keeps today's address, and keeps the replaced copy, so it can be undone.
  - **Undo:** after saving an existing recipe ("Changes saved. Undo" goes back to the previous version), after deleting a recipe ("Deleted “…”. Undo" on the Library), after restoring a version, and after deleting a category (Settings: "Deleted Breakfast. Its 2 recipes are in Mains now. Undo" brings it back in its place and moves back the recipes still there).
  - **Settings:** "Saving order…" with a spinner while a new order saves.
  - **Account:** Recent Problems (unlocked).
  - **Data:** `007_undo_and_versions.sql` (+ rollback): `schema_version()`, `recipe_payload`, `recipe_versions`, `save_recipe_versioned`, `recipe_version_restore`, `restore_recipe`, `deleted_categories` + `category_undelete` (category_delete now remembers), `save_errors` + `log_save_error`, `backup_restore_recipe` / `backup_restore_category`. save-recipe falls back to plain `save_recipe` before 007 runs, so saving keeps working in between.
  - **Checks:** lint, the 39 tests (4 new for the change descriptions), the build and `check:ui --webkit` (200 page views, 0 failures; the versions pages and both Undo banners added, with made-up versions) passed. 007 and its rollback were run in a stand-in Postgres (PGlite) with made-up data: last 5 kept, identical saves skipped, restore keeps the address and can be undone, the other book is refused, category undo puts back the order and only the recipes still moved, the public key can't call any write function or read the error log. WebKit scratch tests with a pretend save-recipe: Saving order…, category Undo, recipe delete Undo, save Undo, Restore, Recent Problems, and the notice (shown when unlocked, not when read-only). The backup and restore scripts ran against the made-up server (a missing photo uploaded again, wrong key and wrong book refused), and `npm run deploy` with a pretend `supabase` command (stops at an old database, doesn't push with uncommitted changes). Not tested: the real database, the deployed function, and the GitHub Action itself.

## Next
1. **Deploy categories and undo:** migration 007 ran 2026-12-01; commit, then `npm run deploy` (it deploys save-recipe and offers to push). Then GitHub → Actions → **Weekly backup → Run workflow** once, and check the run has an artifact. On the iPad: add a category, drag it with a finger, delete it and Undo; edit a recipe and Undo; open Earlier Versions.
2. **After deploying the UI batches:** the iPad checks listed above.
3. **Try a real copy:** with both books unlocked on one device, a recipe's menu → "Copy to Jay's Recipes".

## Docket (queued, not scheduled)
- **Custom book cover** (optional): the cover is now the Home Screen icon's wooden spoon and whisk on ruled paper (`SpoonAndWhisk` in `Stickers.tsx`, used by the `PageFace` cover in `src/components/book/BookView.tsx`). Swap it for an uploaded image or design if Louis wants one later.
- **Decided 2026-10-30:** no login: the two write keys stay (one per book). No print check (Louis isn't interested in printing; the print rules from R1 stay as they are).
- **Decided 2026-11-30:** the write keys are already Louis's own passphrases (done). No Next.js 16 upgrade.

## Documentation: match the Financial Planner project
Louis wants this project's documentation to match the financial planner at
`/Users/louis/Desktop/Career and Financial Future/financial-planner/Specification Documentation/`.
That folder has two Word files. The recipe site should get the same pair:
`Specification Documentation/Recipe_Book_Functional_Specification.docx` and `Recipe_Book_Technical_Specification.docx`.

**Functional Specification layout**
- Title block: app name in caps, "Functional Specification", a one-line subtitle, "Version x.x | date | Document status: Living specification (source of truth)"
- "Document control" table: Application, Companion document, Functional scope, Requirement states
- 1. Purpose and document conventions; 2. Users, access and navigation; then one section per feature area
- Requirements written as `FR-AREA-NNN  Title`, then a paragraph, then an `Acceptance:` line and a `Verification status:` line (e.g. "To verify", "Implemented <date>, owner verification pending", "Deployed and verified by owner <date> (commit abc123)")
- Definitions table (Metric | Definition / rule) where rules apply across the app
- "Functional acceptance test matrix" (ID AT-01… | Test | Expected result)
- "Requirements status and change control" with a dated change log and a "Queued (not scheduled)" list
- Appendix A. Worked examples (Scenario | Expected behavior); Appendix B. Local testing and release workflow

**Technical Specification layout**
- Title block, plus an attribute table: Application, Frontend, Backend / Database, Hosting, Source control, Primary authentication, Document date
- 1. Purpose and Scope (1.1 Primary objectives, 1.2 Out of scope); 2. System Architecture (Layer | Technology table; 2.1 Logical data flow); 3. Authentication, Authorization, and User Isolation; then data model and feature sections; a test/validation table; "Planned / Recommended Enhancements"
- Appendix A. Key Business Rules (Rule | Definition); Appendix B. Repository / Deployment Workflow (Step 1 update code → Step 2 test locally → Step 3 verify with lint/test/build → Step 4 owner commits and pushes, Vercel deploys; migrations in `supabase/migrations`, run by hand with rollback scripts; migration history list)

**How the formatting is matched (done):** `scripts/specs/build_specs.py` copies each planner .docx package (styles, numbering, theme, page setup, footer) and writes a new body using the same paragraph and table XML as the planner. The text lives in `scripts/specs/spec_content.py`. Edit that file, then run `python3 scripts/specs/build_specs.py` to regenerate both files in `Specification Documentation/`. A Quick Look preview (`qlmanage -t -s 900 -o <dir> <file>.docx`) shows the first page for a visual check against the planner docs.
