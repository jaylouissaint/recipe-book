import type { Metadata } from "next";
import { BOOKS } from "@/lib/books";
import { bookParam } from "@/lib/bookParam";

export const metadata: Metadata = { title: "How to Use" };

// How to Use (docs/UI_AUDIT.md batch 5): every longer explanation lives here, so the other pages keep
// one line each. Opened from the ? at the top right and the book menu, and from the pages whose
// explanations moved here.
const SECTIONS = [
  { id: "adding", title: "Adding recipes" },
  { id: "pencil", title: "Writing with the Apple Pencil" },
  { id: "categories", title: "Categories" },
  { id: "undo", title: "Undo and earlier versions" },
  { id: "cooking", title: "Cooking" },
  { id: "week", title: "The week and groceries" },
  { id: "books", title: "Two books and write keys" },
  { id: "offline", title: "Home Screen and offline" },
];

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 rounded-card bg-surface p-6 shadow-card">
      <h2 id={`${id}-title`} className="text-xl font-semibold">
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-body leading-relaxed">{children}</div>
    </section>
  );
}

export default async function Help({ params }: { params: Promise<{ book: string }> }) {
  const book = await bookParam(params);
  const other = BOOKS[book === "ramiya" ? "jay" : "ramiya"].name;
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 md:px-8 md:py-12">
      <h1 className="font-serif text-4xl leading-none md:text-5xl">How to Use</h1>

      <nav aria-label="Contents" className="rounded-card bg-surface p-6 shadow-card">
        <h2 className="text-lg font-semibold">Contents</h2>
        <ol className="mt-3 grid gap-2 text-body sm:grid-cols-2">
          {SECTIONS.map((s, i) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="text-accent underline underline-offset-4">
                <span className="tabular-nums">{i + 1}.</span> {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <Section {...SECTIONS[0]}>
        <p>Tap the green + to add a recipe in one of three ways. You always check the recipe on the writing page before it&apos;s saved.</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong>Save a Recipe from the Web:</strong> paste a link. Most recipe sites publish the recipe for search engines,
            and that&apos;s what gets read: the title, photo, ingredients and steps. The photo is copied in when you save.
            If a site can&apos;t be read, copy the recipe from the page and use Paste a Recipe&apos;s Text instead.
          </li>
          <li>
            <strong>Add from Recipe Photos:</strong> choose a photo of a recipe card or book page, or a PDF. It sits beside
            the writing page while you fill it in, and it&apos;s kept with the recipe as the original.
          </li>
          <li>
            <strong>Enter Your Own Recipe:</strong> write on the lines, or on the page with the Apple Pencil (below).
          </li>
        </ul>
        <p>
          <strong>Pasting text.</strong> On an iPad or iPhone, touch and hold the text in a photo (Live Text), tap Select
          All, then Copy, and paste it into the Paste Text box; for a PDF, select its text and copy it. The page fills in,
          and anything misread is left for you to fix, so check each line.
        </p>
        <p>
          <strong>On the lines.</strong> Each line is one ingredient or step. Start a direction with “-” (or tap ▷) to
          make it a sub-step. On a keyboard, Enter moves to the next line, and Tab and Shift+Tab change a step to a
          sub-step and back.
        </p>
        <p>Recipes from a link or photo say “Check this import” until you edit and save them once.</p>
      </Section>

      <Section {...SECTIONS[1]}>
        <p>
          On the writing page, choose <strong>Write on the Page</strong>. Write the ingredients and steps anywhere with
          the Apple Pencil; fingers scroll the page (turn on Draw with Finger to write with a finger). Add a page when
          you run out of room.
        </p>
        <p>
          The pages are saved as the recipe&apos;s handwritten page and aren&apos;t read into text. Scaling, Add to
          Groceries, Start Cooking and search use typed lines, so a recipe written only by hand shows “Type the Lines”:
          it opens the lines with the handwritten page beside them to copy from.
        </p>
        <p>Scribble also works: write with the Pencil on any line in Write on the Lines and it becomes text.</p>
      </Section>

      <Section {...SECTIONS[2]}>
        <p>
          Each book has its own categories: the colored tabs on the book&apos;s edge and the collections at the top of the
          Library. In Settings, under <strong>Categories</strong>, + Add Category picks a name and a color (up to 8).
          The pencil renames or recolors one; recipes and links to it keep working.
        </p>
        <p>
          Drag a row by its handle to change the order; the book follows it. Deleting a category asks where to move its
          recipes first, so none are lost. Changing categories needs the book&apos;s write key, like any other change.
        </p>
      </Section>

      <Section {...SECTIONS[3]}>
        <p>
          After you save changes to a recipe, a strip at the top says <strong>Changes saved</strong> with{" "}
          <strong>Undo</strong>, which puts it back how it was. Deleting a recipe or a category offers Undo the same way.
        </p>
        <p>
          Each recipe keeps its last 5 earlier versions. Open the recipe&apos;s menu (☰) and choose{" "}
          <strong>Earlier Versions</strong> to see what changed and when, look at any of them, and{" "}
          <strong>Restore</strong> one. Restoring can be undone too. All of this needs the book&apos;s write key.
        </p>
      </Section>

      <Section {...SECTIONS[4]}>
        <p>
          <strong>Servings.</strong> − and + on the Servings box rescale the ingredients with kitchen fractions. Add to
          Groceries and Start Cooking use the scaled amounts.
        </p>
        <p>
          <strong>Start Cooking</strong> opens on the ingredients to gather, then shows one step at a time with the
          ingredients that step uses. Swipe, use the arrow keys, or tap Next Step. The screen stays on while you cook,
          and finishing adds one to the times cooked (so does Mark as Cooked in the recipe menu).
        </p>
        <p>Home picks up where you left off: the step you stopped at, or the last recipe you opened, on this device.</p>
      </Section>

      <Section {...SECTIONS[5]}>
        <p>
          <strong>This week</strong> on Home holds today and the next six days. + Add puts a recipe (with how many it
          should serve) or a note on a day. Add the Week to Groceries adds every planned recipe&apos;s ingredients, one
          section each, to untick what you already have.
        </p>
        <p>
          <strong>Groceries</strong> is one list everyone shares. Add to Groceries on a recipe adds its ingredients at the
          current serving size; + Add Item adds anything else. Checked items move to the bottom. Group by recipe is
          remembered on this device.
        </p>
      </Section>

      <Section {...SECTIONS[6]}>
        <p>
          The round badge at the top right, with the book&apos;s initial, opens the book menu: switch to {other},
          Account, Settings and How to Use. Each book has its own recipes, groceries and week. In Account,{" "}
          <strong>Who&apos;s using this</strong> switches this device to a book and remembers it, so the site opens there.
        </p>
        <p>
          Everyone can read; changing a book needs its <strong>write key</strong>, entered once per device under Editing
          in Account. A key only changes its own book, and it stays on the device for a year (or until you lock it).
          With both books unlocked, a recipe&apos;s menu can copy it to {other}.
        </p>
      </Section>

      <Section {...SECTIONS[7]}>
        <p>
          In Safari, tap Share, then Add to Home Screen. The book opens full screen like an app, with its own name and
          icon; each book can have its own shortcut. The Home Screen app keeps its own storage, so unlock editing once
          inside it.
        </p>
        <p>
          <strong>Offline.</strong> Pages you&apos;ve opened on this device, and their pictures, still open with no signal.
          Grocery check-offs made offline are kept on the device and sent when you&apos;re back online; adding and clearing
          need a connection. Changes made on another device show here within a second or two.
        </p>
      </Section>
    </main>
  );
}
