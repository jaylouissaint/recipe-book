# Recipe Book — Design (website)

Status: agreed 2026-10-27 and built on the website (R1–R4). A native iPad app was dropped on 2026-10-29; on the iPad the website is used from the Home Screen. It is modeled on the Deglaze app (demo video: https://cdn.deglaze.app/photos/videos/DeglazeBookDemo.mp4), with three differences: handwriting is part of the design, the **writing page looks like the book page** (the sweet chili chicken photo, `docs/reference/recipe-book-page.jpg`), and **nothing relies on an AI service**.

## Decisions (Louis, 2026-10-27)
- **Light only.** White and cream backgrounds; no dark mode.
- **Accent: Deglaze green** `#1F4D3D` for buttons, the + button, active tabs and links.
- **Home = the kitchen** (changed 2026-10-29; it was the book shelf): the page you open before cooking or shopping. The Library is where you browse.
- **Recipe view = the video's layout, in handwriting on cream**: titles and ingredients in the handwriting font.
- **Adding recipes on the website:** Save from the web, Add from photos, Enter your own. The website is no longer read-only.
- **Groceries: one simple list.** Not sorted by aisle or date; it can optionally be grouped by recipe.
- **Less AI:** web import reads the recipe data that recipe sites publish (schema.org), text from photos comes from the iPad's Live Text (copied and pasted), and simple rules sort the text. You always review before saving. The video's "imported with AI" warning becomes a "Check this import" note on recipes that came from a link or photo.

## Look
| Token | Value | Use |
|---|---|---|
| `--bg` | `#FBF8F2` cream | Page background |
| `--surface` | `#FFFFFF` | Cards, sheets, the tab bar |
| `--surface-muted` | `#F1EEE8` | Search pill, inactive segment, notes |
| `--text` | `#1C1B19` | UI text |
| `--text-muted` | `#6E6A64` (darkened 2026-11-24 for 4.5:1) | "by …", source line, placeholders |
| `--divider` | `#E8E4DD` | Hairlines between sections |
| `--accent` | `#1F4D3D` | Primary buttons, + button, active tab, links |
| `--ink` | `#7B3F61` plum | Handwritten recipe content (titles, ingredients, steps) |
| Card | radius 20px (`rounded-card`), shadow `shadow-card` | Recipe and grocery cards, stat boxes, menus, the recipe photo |
| Inner | radius 12px (`rounded-inner`) | Thumbnails inside cards, banners |
| Small | radius 6px (`rounded-small`) | Category tabs, chips, the paper page |
| Sheet | radius 28px (`rounded-sheet`) | Sheets and dialogs |
| Button | full radius, 44px, 16px semibold, sized to its label (`.btn btn-primary` green, `.btn btn-secondary` outlined) | Every action; 52px (`btn-bar`) in the sticky bottom bars, where the buttons share the width |

The book-page tokens (ruled lines `#DDD8DC`, label gray `#717171`, mauve `#837180`, tab colors, raspberry `#A3174B`) stay for the writing page, the handwritten-page view and the category tabs. The category tabs keep the book's colors with **dark labels** (white on them was about 2:1; changed 2026-11-24).

**Design system (2026-11-24, docs/UI_AUDIT.md).** Every color, corner, text size, shadow and spacing step is a token in `src/app/globals.css`; components use the Tailwind names (`text-muted`, `rounded-card`, `text-body`, `shadow-paper`, `pb-bar` …), never raw values. Spacing uses 4 / 8 / 12 / 16 / 24 / 32 / 48px. Text is at least 4.5:1 against its background (3:1 for large text). Numbers that line up use tabular figures; headings break evenly and paragraphs avoid a lone last word; buttons and labels stay on one line. Button labels are Title Case. A panel's actions sit at the top right of its heading (below it on phones); the recipe, writing and Start Cooking pages keep their sticky bottom buttons. One line-icon set (`Icons.tsx`) replaces text symbols such as › × − ✓ ★; the book's ▷ and – step marks stay. Animations stop under Reduce Motion. `npm run check:ui` checks the pages against these rules with made-up data.

**Feedback and motion (2026-11-28).** While saving, a button is disabled and shows a small spinner; after success it shows "✓ Saved" for about two seconds (Mark as Cooked, the cover photo). A failed save never shows "Saved", and its error stays until the next action (the star's error, until the next tap). Success messages ("Filled in 12 ingredients…") fade away after about five seconds. Pages that load show grey placeholder shapes of their own layout instead of text (the recipe, writing, Start Cooking and book pages, the week strip, the pick-up card). Sheets rise in; the filter tray, new forms and opened sections slide in briefly.

**Explanations live on How to Use** (`/help`, linked from Settings, 2026-11-28): adding recipes and pasting text, the Apple Pencil, cooking, the week and groceries, the two books and keys, the Home Screen and offline, with a table of contents. Other pages keep one line, with a "How it works" link where it helps.

**Fonts** (Google Fonts, plus Ramiya's own handwriting for recipe content in her book since 2026-10-30, with Patrick Hand for characters it lacks; Jay's book uses Patrick Hand):
- Page titles ("My Recipes", "Groceries"): **Instrument Serif**, close to the video's high-contrast serif.
- UI text, buttons, labels: **Figtree**.
- Recipe content: **Patrick Hand** in plum (until the custom handwriting font exists).
- Book-page labels on the writing page: Montserrat small caps and Zilla Slab "recipe:", as now.

## Navigation
- **iPad and wider (changed 2026-10-29):** a floating capsule at the top centre, like iPadOS's own tab bar: Home, Library, Groceries, with the current tab as a white pill. At the top right, in a small pill of the same style: **?** (How to Use) and a round **book badge** with the book's initial (2026-11-30, replacing the Settings tab). The badge opens the book menu: the book's name and whether editing is unlocked, **Switch to Jay's Recipes** (or Ramiya's), **Account** (Who's using this, write keys), **Settings** (Categories) and **How to Use**; a tap outside, Escape or going to a page closes it. The recipe page's sticky header stops just under the pill. A sidebar button at its left moves the menu to a **sidebar** on the left (with a button to move it back), where How to Use and the book badge (with the book's name, opening the menu upward) sit at the bottom; the choice is remembered per browser. The tapped tab lights up at once.
- **Phones:** a bottom tab bar with Home, Library and Groceries (hidden on recipe and writing pages, which have their own bottom buttons), a floating green **+** at the bottom right, and **?** and the book badge at the top right of the page (scrolling with it; not on recipe and writing pages).
- **+** opens the **Add sheet** (white, with hairline dividers and line icons):
  1. 🔗 Save a Recipe from the Web
  2. 📷 Add from Recipe Photos
  3. ⊕ Enter Your Own Recipe

## Screens
**Home.** Serif title "Ramiya’s Recipes", then:
- **Pick up where you left off:** "Continue cooking" (where Start Cooking was left in this browser, in the last day: "step 2 of 4", opening Start Cooking there at the same serving size), else "Last opened", plus a **Surprise me** button that opens a random recipe.
- **This week:** today and the next 6 days as a strip of day cards ("Today", "Tomorrow", then "Thu, Nov 26"). Each day holds recipes (with how many they should serve) or a plain note ("leftovers"); "+ Add" opens a sheet to pick a recipe (search, servings − +, then Add Meal at the top right) or, behind "+ Add Note", write a note; × removes. **Add the Week to Groceries** opens the grocery sheet with every planned recipe at its planned servings, one section each, all ticked. Stored in the database (`meal_plan`), so every device sees the same week.
- **Groceries at a glance:** how many items are left to buy, the first few, and "Open the list".
- **Haven't made in a while:** favorites and recipes cooked before that haven't been made in 3 weeks (and aren't planned), longest ago first, as small cards with "last made 5 weeks ago" or "not made yet".
- **On phones** (2026-10-30), Home fits about one screen: the week's button is a small "+ Groceries"; day cards are narrower; "Haven't made in a while" cards are short and wide (photo beside the title); the pick-up card is one slim line ("Not sure what to cook?") until there's something to pick up; Groceries and To finish are one tappable row each ("28 items left to buy ›") instead of cards.
- **To finish:** recipes written only on the Pencil page, with "Type the lines" (they can't be scaled, added to Groceries or cooked with Start Cooking until they have typed lines).

**Book view (`/book`, the List | Book toggle on the Library, moved from Home 2026-10-29).** The whole recipe book to flip through like the spiral book:
- **Pages:** every page is the same size (about 0.78 wide to 1 tall), sized to fit the screen, with whole ruled lines. Fewer, bigger lines on small screens (18–30 lines per page) keep the writing readable.
- **Long recipes:** a recipe that doesn't fit continues on the next page, which starts "recipe: … (continued)". No page is ever longer than the screen.
- **Layout:** an open two-page spread with the spiral down the middle on landscape screens (iPad landscape, desktop); one page with the spiral on its left edge on phones and portrait.
- **What's in it:** the cover (the Home Screen icon's wooden spoon and whisk on cream ruled paper, 2026-10-29), then contents with page numbers, then recipes grouped by category in tab order.
- **Getting around:** turn pages by swiping, with the arrow keys, or with the ‹ › buttons, with a page-turn animation (none with Reduce Motion). The colored category tabs on the outer edge jump to that section; contents entries jump to their recipe.
- **Stickers:** the rolling pin by INGREDIENTS; the whisk and spoon and the plate setting stand up from DIRECTIONS into the empty line above it. When DIRECTIONS starts a page there's no line above, so that page goes without them (2026-11-29; they used to be cut in half).
- **Links:** each recipe's first page has "open recipe →". The recipe view's menu has "Open in the book" (`/book#slug`).

**Library ("My Recipes").** Serif title with the **List | Book** switch, a search pill ("Search your library") and a **Filters** button (the tags, with a count of those on; 2026-11-24). Active tags show as removable chips with **Clear All**, and "3 of 12 recipes" appears only while a filter hides something. Below the search, the four categories and Favorites as **collections**, always showing: a tile each, covered with that collection's newest recipe photo (its tab color when it has none), with its name and how many recipes (2026-11-29; they were colored tabs, and before that Home's shelves). Tapping one shows only those, with a green ring and check; on phones they scroll sideways ( `/library?category=mains` or `?favorites=1` opens with one on, and the old `/category/…` pages lead there). Then a list of white rounded cards. Each card has:
- a photo thumbnail on the left: the recipe photo, else the handwritten page, else the original card, else the title's first letter in large handwriting on the category's tab color (cream if no category; 2026-11-29). The same placeholder shows on Home and the recipe page
- the title in handwriting, first
- one quiet line of facts below it, with no icons: where it's from (the site or cookbook name, "From a photo", "Written by hand", "From my recipe book"), "by …" when there is an author, and "Cooked 5×" once it has been cooked (2026-11-29)
- a **star** in a small cream circle on the thumbnail's top right corner, the card's only icon (2026-11-29): tapping it (unlocked devices) adds the recipe to Favorites on Home or takes it off; locked devices see the favorites' stars. Favorite is no longer a tag checkbox (2026-10-29)

Two columns on iPad, three on desktop.

**Recipe view.**
- **Top bar:** back, share, menu (Open in the book, View handwritten page / View original card, Edit, Mark as cooked, Delete, and **Copy to Jay's Recipes** / Ramiya's when the other book is unlocked on this device: a separate copy in the other book).
- **Hero:** the photo in a rounded container, shown whole at its own shape (never cropped), up to about two-thirds of the screen tall.
- **Title:** large, in handwriting.
- **Check this import note:** a muted pill, only on recipes imported from a link or photo until the first edit.
- **By and from:** "by Author" and "from Source" with underlined links.
- **Stats:** a row of Servings, Prep and Cook, which also opens the serving scaler.
- **Tags:** small pills.
- **Notes** (2026-11-29): a white card under the stats, before the ingredients, so they're read before cooking. One note per line, newest first; **+ Add Note** (unlocked, top right) saves a line dated today ("Nov 29, 2026 — Used less sugar"). Lines without a date (older notes, or typed on the writing page) show as they are. They're the recipe's notes field, so the writing page and the book show the same lines.
- **Ingredients:** a sans heading; group names in muted small caps; items in handwriting on plain cream lines with hairline dividers.
- **Directions:** numbered steps in handwriting, with indented "–" sub-steps.
- **Bottom buttons:** sticky "Add to Groceries" (outline) and "Start Cooking" (filled green). A recipe written only on the Pencil page shows "Type the lines" there instead, which opens the writing page on the lines with the handwritten page beside them (with a Paste text box for Live Text).
- **Wide screens** (from 1024px: iPad sideways, desktop): ingredients sit in a left column and directions in a right one. The ingredients stay pinned beside the steps as you scroll (2026-11-29), scrolling on their own if longer than the screen, so you never scroll back up mid-step.

**Writing page ("Enter your own", also Edit).** The book page from the sweet chili chicken photo:
- a cream ruled page with "Add a photo" at the top right, the "recipe:" title line, the mauve stat box and the circle tag checkboxes (Quick & Easy, Slow Cooker, One Pot/Pan, Air Fryer, Veg; the rest were removed 2026-10-29)
- INGREDIENTS in two columns and DIRECTIONS with ▷ and – lines
- one field per ruled line, in handwriting and plum ink
- spiral and stickers on wide screens
- "Unsaved changes" shows above the bottom buttons while anything isn't saved, and Cancel asks before discarding it (2026-11-24)

Scribble works on the iPad in Safari: write with the Apple Pencil on any line and it becomes text. **Page mode** ("Write on the lines" | "Write on the page"): the fields at the top stay (title, stats, tags, category, photo), and the ingredients, directions and notes become ruled pages to write on with the Apple Pencil (pen, eraser, undo, clear, "Draw with finger", "+ Add a page"; fingers scroll). The pages are saved one under the other as one picture. The writing is kept as the handwritten page and isn't read into text; a recipe with only a handwritten page shows that page in the recipe view and the book, and it's the thumbnail when there's no photo. The bottom bar has Cancel and Save.

**Save from the web.** Paste a link, and the site reads the page's published recipe data: title, photo, author, site, servings, times, ingredients and steps. The result opens in the writing page for review. If the page has no recipe data, the writing page opens with just the link and title filled in, plus the Paste text box. Some sites refuse to be read by other sites; then the writing page opens with the link and the Paste text box, to copy the recipe in from the page. Only public web addresses work, and the photo is copied in when the recipe is saved.

**Add from photos.**
- Upload the photo or PDF. It shows beside the writing page (above it on narrow screens), with a "Paste text" box for iPad Live Text, plus manual entry. "Paste a recipe's text" is also on Enter your own.
- The original is kept as the original card.

**Start Cooking.** Full screen. It opens on "Gather your ingredients" (a checklist at the current serving size), then shows one step at a time in large handwriting, with the ingredients that step uses above it: a step that names a section ("make coconut lime drizzle") gets that whole section, and other ingredients show when one of their main words is in the step. Next and Back buttons, swipe, or the arrow keys; sub-steps can be checked off. The screen stays awake. The last page, "enjoy!", adds one to times cooked.

**Groceries.** Serif title, with "Clear Checked", "Clear All" and **+ Add Item** at the top right (the add field opens below it, 2026-11-24). One list of white rounded rows: the item in handwriting, a checkbox, and the recipe's small thumbnail; checked items move to the bottom. An optional "Group by recipe" switch (remembered per browser). Checked items are grey and struck through. The "Add an item" field (behind + Add Item) adds one item by hand. "Add to Groceries" on a recipe opens a sheet of its ingredients at the current serving size, all ticked, to untick what you already have; Cancel and "Add 14 Items" sit at the top right of the sheet. Locked browsers see the list read-only.

**Serving scaler.** − and + on the Servings box (or ×½ to ×4 for recipes without a serving count) rescale the ingredients with kitchen fractions (⅓ c × 1½ = ½ c), and Add to Groceries and Start Cooking use the scaled amounts.

**Account** (book menu, 2026-11-30). **Who's using this: Ramiya | Jay** switches the device to that book (Ramiya's Recipes or Jay's Recipes), each with its own recipes, groceries and week, and remembers it. **Editing** has a line per book: unlock it with that book's write key (a key only changes its own book), or lock it. "Unlock in Account" links on locked pages lead here. **Recent Problems** (unlocked, 2026-12-01): the book's last 20 failed saves, with when and what ("Reordering categories") and the message.

**Undo and earlier versions** (2026-12-01, migration 007). Unlocked devices only. After saving an existing recipe, a strip at the top of the recipe says "Changes saved." with **Undo** and ×; after deleting one, the Library says "Deleted “Sample stew”." with **Undo** (which opens it again). The recipe menu's **Earlier Versions** lists the copies kept before each of the last 5 saves, newest first: "Until Nov 29, 2026 at 5:36 PM", "Changed after this: Ingredients, Notes", **Show this version** (its ingredients, directions and notes) and **Restore**. Restoring keeps today's address and keeps the replaced copy as an earlier version, then shows "Earlier version restored." with Undo. When Supabase is behind the website, unlocked devices see "The server needs an update." at the top of each page.

**Settings** (book menu). **Categories** (2026-11-30, migration 006): the book's own list in its order, each row with a drag handle (the arrow keys move it too), its color, name and recipe count, Edit (pencil) and Delete (trash). **+ Add Category** (top right) opens a form with a name (up to 30 letters) and one of eight tested tab colors (mustard, orange, pink, blue, mint, green, lilac, sand); a book can have up to 8. Renaming keeps the hidden slug, so recipes and `?category=` links keep working. Delete asks where to move its recipes ("Move its 4 recipes to [Mains]") and the last one can't be deleted. While a new order saves, "Saving order…" shows in the description with a spinner, then "✓ Order saved"; the dropped row stays where it was put. After a delete, "Deleted Breakfast. Its 2 recipes are in Mains now." with **Undo** (migration 007) brings it back in its place and moves back the recipes still there. Locked devices see the list read-only. The order sets the book's order, its side tabs (they shrink and end in "…" when there are many), the contents and the Library's collections. Each book can have its own Home Screen shortcut, name and icon (Jay's: a blue jay).

**Home Screen app.** Added to the Home Screen, the site opens full screen like an app, with the whisk-and-spoon icon and the name "Ramiya’s Recipes": no Safari address bar or buttons. The tabs, back buttons and × get around; the writing page's Cancel goes back, or to the recipe or Library. It keeps its own storage apart from Safari, so editing is unlocked once inside it. Links to other websites open separately.

**Offline.** Pages opened on a device (recipes, Home, Library, Groceries, the book) and their pictures still open with no signal. A dark strip at the top says "You’re offline. Pages you’ve opened still work." (shortened 2026-11-28; the rest is on How to Use) A page never opened on that device shows a short "You're offline" page with links to Home and Groceries. Checking off groceries works offline: the check-offs show as checked, "N check-offs saved on this device" says so, and they're sent when the connection is back. Adding and clearing need a connection.

**Live updates.** A change on one device (a recipe, a check-off, a meal) shows on every other open device within about a second, without reloading; pages also refresh when brought back to the front.

**Paste text from a handwritten card.** Live Text often runs lines together, splits a word across lines and misreads letters ("1709" for 170g, "6q" for 6g, "sugaR"). The paste rules fix what they safely can (docs/PLAN.md §4C and the specs, FR-PASTE-001); misread words are left as they are for the review.

## Behavior notes
- Everyone can read. **Editing on the website** shows only after the device is unlocked with the write key. It's kept in a secure, httpOnly cookie for one year and can be locked again in Settings. Writes go through the website's server to the `save-recipe` function, so the key never reaches page scripts.
- Recipes imported from a link or photo show "Check this import" until edited and saved once.
- Times cooked goes up by one when "Start Cooking" reaches the last step, or from the menu.
