# UI audit and plan (2026-11-24)

The finance app's UI rules, applied to the recipe book without changing its look (docs/DESIGN.md
stays: cream, green accent, handwriting, tab bar, iPad capsule). Every page and component was
checked. Status: **all seven batches built (1–4 on 2026-11-24, 5–7 on 2026-11-28), not deployed.** No sort control (Louis, 2026-11-24).

Decisions (Louis, 2026-11-24):
- **Book colors:** the category tabs keep their colors, with dark labels instead of white. The grey
  labels and the mauve are darkened just enough to reach 4.5:1.
- **Library filters:** the category tabs and Favorites stay visible; tags go behind a Filters
  button with a count, removable chips and Clear All.
- **Security policy:** `script-src 'self' 'unsafe-inline'`, so pages stay cached and offline.
  The headers went into `next.config.ts` instead of `vercel.json` (2026-11-28): Vercel sends them the
  same way, and `next start` serves them too, so the production build and the look check test them.
  Nonces would make every page render on each visit.
- **Sheets:** Cancel and the main button go at the top right of the heading (below it on phones).
  The sticky bottom buttons on the recipe, writing and Start Cooking pages stay, as DESIGN.md fixes them.

## Audit, by rule

### 1. Design system
**Raw colors outside the tokens**
- [Stickers.tsx](../src/components/Stickers.tsx) lines 8–64: 14 hex values (teal, blue, green, wood, steel, grey).
- [Spiral.tsx](../src/components/Spiral.tsx) lines 6–8: `#fbf8f2`, `#b9b9bd` in an SVG data URL.
- [PencilPage.tsx](../src/components/PencilPage.tsx) lines 18–20: canvas ink, rule and paper colors.
- [layout.tsx](../src/app/layout.tsx) line 66: `themeColor`. This must stay a literal (browser metadata), so it's a documented exception.

**Shadows written by hand** (should be tokens)
- `0 2px 12px rgba(0,0,0,.12)` on the paper: RecipeEditor:478, PencilPage:341, RecipeView:146.
- `0 2px 14px` in BookView:423.
- `0 6px 20px` on the + button, AddButton:22.

**Corner radii.** Seven values are in use: 4 (`sm`), 6 (`md`), 8 (`lg`), 12 (`xl`), 16 (`2xl`, 29 places), 20 (`[20px]`, 13 places) and 28 (`[28px]`, sheets), plus full. Nesting is wrong in two places:
- Library card thumbnails are 16px inside a 20px card with 8px padding; they should be 12.
- The Home "Haven't made in a while" thumbnails have the same problem.

Proposed scale: **6 / 12 / 20 / 28 + full** (tab, inner, card, sheet).

**Spacing.** Off-scale steps: 2px (`0.5`, 7 places), 6px (`1.5`, 11), 10px (`2.5`, 13), 14px (`3.5`, 8), 20px (`5`, 22) and 40px (`10`). Proposed scale: **4 / 8 / 12 / 16 / 24 / 32 / 48**.
- Bar clearances (`pb-28`, `pb-32`) become named tokens.
- The book view's `em` spacing scales with the page size, so it counts as computed and is exempt.

**Text sizes.** Ten one-off pixel sizes: 11, 12, 13, 14, 15, 16 and 17px, plus `2rem` and `2.6rem` titles. Proposed scale:
- caption 12
- small 14
- body 15
- input and button 16
- the existing heading sizes

**Contrast** (measured)
| Pair | Now | Fix |
|---|---|---|
| Muted grey `#77736C` on cream | 4.45 | `#706C66`: 4.92 |
| Muted grey on the grey pill and banners | 4.07 | same token: 4.50 |
| Book label grey `#8C8C8C` (INGREDIENTS, tags, "recipe:") | 3.17 | `#717171`: 4.60 |
| White on mauve (stat box labels) | 3.40 | mauve `#837180`: 4.53 |
| White on the category tabs | 1.8–2.2 | dark text: 7.8–9.7 |
| `text-muted/70`, "nothing yet" on day cards (WeekPlan:151) | 2.70 | full muted |
| Placeholders `ink/30` on the writing page (RecipeEditor:132 and others) | 1.63 | `ink/60` (≥ 4.5 for large handwriting) |
| Checked grocery rows (whole row at 60% opacity, GroceryList:245) | 2.96 | full color plus strike-through |

**Inline styles**
- Fine as they are, because the values are computed from data: BookView geometry, CookMode progress width, Spiral ring size and PencilPage aspect ratio.
- Become classes:
  - BookBlocks lines 27, 93, 102, 120, 145, 160, 169, 174, 183, 195, 202 and 209 (`lineHeight`/`height: var(--line)`, which becomes `leading-(--line)`/`h-(--line)`).
  - Thumb:33 (`.thumb-initial`).
  - PencilPage `touchAction` (`touch-none` or `touch-pan`).
  - BookView:334 `left: 100%` (`left-full`).

### 2. Typography and alignment
- **No tabular numbers anywhere.** Needed for:
  - Servings, Prep and Cook (RecipeView, Scale)
  - "2 of 4" in Start Cooking
  - the book's page numbers and "3 / 40"
  - the times-cooked count (LibraryCard)
  - "28 items left to buy"
  - the servings counter in Add a Meal
  - day numbers
- **No `text-wrap: balance` or `pretty`.** One global rule handles headings and paragraphs.
- **Alignment**
  - **Stat boxes** (RecipeView:17, Scale:64): the Servings value sits between 32px buttons, but Prep and Cook don't have them, so the three values sit at different heights. Fix: a fixed value-row height.
  - **"Haven't made in a while" cards** (Home:59): the title runs one or two lines, so the "last made" label lands at different heights. Fix: pin it to the card's bottom.
  - **Book view page counter** (`min-w-28`): it already has a fixed width. Good.
- **Italics:** none. Good.

### 3. Clutter
**Redundant eyebrow labels**
- "Before you start" above "Gather your ingredients" (CookMode:103).
- "Step 1" above the step (CookMode:131), which repeats "1 of 4" in the header.
- Not eyebrows, so they stay: "Continue cooking" and "Last opened" in the pick-up card (they name what the link is), the day names and the ingredient section names.

**Filler badges and counts:** none. A "3 of 12 recipes" count will appear only while a filter hides something.

**Explanations to move to a new How to Use page** (`/help`, linked from Settings, with a table of contents). Each place keeps one line:
| Where | Now | Keeps |
|---|---|---|
| Save from the web (WebImport:64) | 3 sentences on schema.org | "Paste a link to a recipe." |
| Add from photos (PhotoImport:31) | 3 sentences, Live Text | "A photo of a recipe card or page, or a PDF." |
| Writing page, page mode (RecipeEditor:647) | 3 sentences | "Write anywhere with the Apple Pencil; fingers scroll." |
| Writing page, directions hint (RecipeEditor:700) | "-", ▷ and Tab keys | "Start a line with “-” for a sub-step." |
| Paste text boxes (RecipeEditor:924, 952) | Live Text steps | "Paste the recipe's text here." |
| Home, To finish (Home:130) | why lines matter | nothing (the link says Type the Lines) |
| Settings, Editing (Settings:25) | how keys work, how long they last | "Each book has its own write key." |
| Offline strip (Offline:24) | 2 clauses | "You’re offline. Opened pages still work." |

How to Use sections: Adding recipes (web, photos, your own, pasting text with Live Text) · Writing with the Apple Pencil · Cooking (servings, Start Cooking, the screen staying on) · The week and groceries · Two books and write keys · Home Screen and offline.

**Hidden secondary forms**
- Groceries' "Add an item" field (GroceryList:171) goes behind "+ Add Item". The list itself is the page's job.
- Add a Meal's note field (WeekPlan:286) goes behind "+ Add Note".
- Already hidden: "Paste a recipe's text" and "More details".

**Cancel**
- The writing page's Cancel (RecipeEditor:792) leaves without asking. Today the draft survives in this browser, which surprises people. It should ask "Discard your changes?" when something changed.
- Add a Meal with a note typed in should ask too.

**Filters** (LibraryList:67–130)
- Now: an icon-only button, a dot when filtering, and a "Clear filters" link inside the tray.
- After: a **Filters** button with a count, active tags as removable chips under the search, and Clear All.
- There's no sort control today. Adding one (A–Z, recently added, most cooked) is optional; see batch 4.

### 4. Buttons and actions
**Main-button styles vary.** Nine different combinations:
- Heights: 40, 44, 48, 52, 56px and padding-only.
- Text: 13 to 17px.
- Most stretch to full width: WebImport:96, PhotoImport:44, AddMeal:313, GrocerySheet:119, GrocerySheet success:62.

The fix is one `.btn` (44px, 16px semibold, full round, sized to its text) in primary (green) and secondary (outlined).
- Kept: the DESIGN.md sticky bars stay 52px and share the width.
- Changed: Start Cooking's footer goes from 56 to 52.

**Outlined buttons with green text.** "Add to Groceries" (KitchenButtons:30) and Surprise Me are outlined in green text, but Cancel and Add Note are outlined in black. All secondary buttons will use the same text color.

**Position.** Main buttons sit at the bottom of the sheets (AddMeal, GrocerySheet), and the forms on Save from the web and Add from photos have them below their field. Sheets get Cancel and the main button at the top right of the heading (submitting with `form="…"`). Single-field forms (Unlock, Add Item, the link field) keep the button at the end of the field, like the search pill.

**Title Case.** Labels change as follows:
- Clear checked → Clear Checked
- Clear all → Clear All
- Surprise me → Surprise Me
- Open the list → Open the List
- Type the lines → Type the Lines
- Get the recipe → Get the Recipe
- Fill in the page → Fill In the Page
- Add note → Add Note
- Select all/none → Select All/None
- Discard it → Discard Draft
- Add a photo → Add a Photo
- Change photo → Change Photo
- Change cover → Change Cover
- Add a cover photo → Add a Cover Photo
- Choose a photo or PDF → Choose a Photo or PDF
- Next step → Next Step
- Back to the recipe → Back to the Recipe
- Open full size → Open Full Size
- View list → View List
- + add a section → + Add a Section
- The recipe menu: Open in the Book, Edit Recipe, Mark as Cooked, View the Original, View Handwritten Page
- The segment labels: Write on the Lines, Write on the Page

**No unsaved marker.** The writing page doesn't show unsaved changes. An "Unsaved changes" tag goes beside its Save.

### 5. Status and dates
- **Day cards** (WeekPlan:27) show "Wed 26", a locale format without the month. They become "Wed, Nov 26".
- No ISO dates are shown anywhere. Good.
- Status already appears once per row ("last made 5 weeks ago", times cooked). It stays worded; the Home cards' label becomes Sentence case.
- `nowrap` is missing on buttons, status labels, counts and day labels. It goes in the `.btn` class and the status class.

### 6. Saving and feedback
**Save models already fit:** one Save on the writing page; the star, the photo, grocery check-offs and "Group by recipe" save on change and put themselves back if the save fails.

**What's missing**
- **No spinners or `aria-busy`.** The text changes to "Saving…" in 9 places: RecipeEditor, CoverPhoto, CopyToBook, WebImport, UnlockForm (2), AddMeal, GrocerySheet and MarkCooked.
- **No "Saved ✓".**
  - Mark as Cooked leaves "Cooked 3 times" in the menu forever.
  - The star, the cover photo and the unlock give no confirmation.

**Errors that clear themselves.** Errors should stay until the next action.
- The star's error disappears after 4 seconds (FavoriteStar:23).
- A failed grocery check-off's error isn't cleared by the next check-off (GroceryList:98).

**Success messages that never fade:** "Filled in 12 lines" (PasteText) and "Restored your unsaved draft" (it has a Discard button, so it stays until used).

**Loading.** No `loading.tsx` anywhere, so slow loads show nothing:
- the edit page and Start Cooking render on each visit;
- the book view shows the text "opening the book…" (BookView:108);
- the week strip and the pick-up card are blank until the browser's date is known.

Fix: grey placeholder shapes in each layout, plus an `sr-only` "Loading…".

**Motion**
- None on the filter tray, the "More details" section or opened forms.
- Only the book's page turn checks Reduce Motion. The card hover lift, the tab slide on the writing page and the Start Cooking progress bar ignore it.

Fix: one global `prefers-reduced-motion` rule plus short slide-ins.

### 7. Icons
**Text symbols used as icons**
- `›` on the Home rows (Home:76, 87)
- `★` on the Favorites tab (LibraryList:101)
- `×` for remove and close (WeekPlan:145, CookMode:88)
- `−` and `+` on the servings buttons (Scale:68, WeekPlan:241)
- `+` on the grocery add button (GroceryList:189)
- `✓` in Start Cooking (CookMode:201)
- "open recipe →" in the book (BookBlocks:225)

**Icons drawn outside the set**
- The star (FavoriteStar:74) moves into Icons.tsx.
- The book view's "next" is BackIcon rotated, so a proper Chevron gets added.

**New icons for the set:** Close, Check, Minus, Star (outline and filled), Chevron left and right.

**Kept as book design, not icons:**
- the ▷ and – step markers (they're the book's own handwriting marks);
- the circle tag checkboxes and stickers on the writing page.

**Accessibility.** The times-cooked pot icon (LibraryCard:27) has only a `title` tooltip. It gets an `sr-only` "cooked 3 times".

### 8. Forms
- **Dropdowns:** none (`<select>` isn't used). Good.
- **Weight of typed text:** normal everywhere. Good.
- **Under 16px:** the Paste text box is 15px (RecipeEditor:836), so iPhone Safari zooms in. Every other field is 16px or handwriting at 20px.

### 9. Look check
Doesn't exist yet.

### 10. Security headers
There's no `vercel.json` and no headers. What the policy must allow for:
- inline scripts from Next.js (`'unsafe-inline'`, decided above) and inline styles (React style props and next/font);
- fonts served by the site itself (next/font copies Google Fonts in, so there's no Google domain);
- Supabase over https and wss (data, Realtime and Storage pictures);
- the service worker (`worker-src 'self'`);
- `blob:` for photo and PDF previews (the PDF preview is a blob iframe);
- recipe sites' photos before saving (`img-src https:`; images can't run code).

The Permissions-Policy must leave `screen-wake-lock` on (Start Cooking). Choosing a photo still works with `camera=()`, because it's the system picker.

## Plan, in batches

Each batch ends with:
- lint, tests and the build (in the scratch copy while `npm run dev` runs), each reported as passed, failed or not run;
- the look check at four widths, with screenshots reviewed;
- docs (DESIGN.md, HANDOFF.md, this file) and specs updated;
- a suggested commit message. Nothing gets committed.

1. **Look check first** (`npm run check:ui`), so every later batch is measured by it.
   - **Setup**
     - `playwright-core` with the installed Chrome (`channel: 'chrome'`).
     - Fake recipes, groceries and a week, served by a small local stand-in for Supabase. The run stops if the site's Supabase address isn't that local one, and the browser blocks `*.supabase.co`.
     - It builds into its own folder, so it never collides with `npm run dev`.
     - It also runs WebKit (Safari's engine) when Playwright's WebKit is installed, since iPad Safari comes first.
   - **Coverage:** every page at 390, 768, 1024 and 1440px.
   - **Checks:** sideways scroll, contrast, wrapped labels, stuck placeholders, error banners and console errors.
   - **Proof:** a planted broken page must trip every check.
2. **Tokens and contrast**
   - Color, radius, spacing, type and shadow tokens in globals.css.
   - The sticker, spiral and canvas colors become tokens (the canvas reads them from CSS).
   - The contrast fixes above, including dark tab labels.
   - Nested radii fixed; inline styles become classes.
   - Global `text-wrap`, tabular numbers and the reduced-motion rule.
3. **Icons, typography, alignment and dates**
   - The new icons replace the text symbols.
   - Stat boxes and the Home cards are aligned.
   - Day cards read "Wed, Nov 26".
   - `nowrap` on labels.
4. **Buttons, forms and clutter**
   - `.btn` primary and secondary; Title Case.
   - Sheet actions at the top right.
   - "Unsaved changes" and Cancel confirmations.
   - "+ Add Item" and "+ Add Note".
   - Paste text at 16px.
   - Eyebrows removed.
   - Library Filters with a count, chips and Clear All, plus "3 of 12" while filtering.
   - No sort menu (decided 2026-11-24).
5. **How to Use page** (`/help` in both books, linked from Settings). The explanations move there, and each place keeps one line.
6. **Saving and feedback**
   - A spinner with `aria-busy`, and "Saved ✓" for 2 seconds.
   - Errors stay until the next action; success messages fade after 5 seconds.
   - `loading.tsx` placeholders for the recipe, edit, Start Cooking and book pages, plus the week strip and pick-up card.
   - Slide-ins for the filter tray, "More details" and new forms.
7. **Security headers** in `vercel.json`. Tested with the production build and the look check, looking for "Refused to…" in the console, before proposing deployment.
