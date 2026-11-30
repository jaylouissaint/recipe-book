-- 006_categories
-- Categories you can add, rename, recolor, reorder and delete in Settings (docs/DESIGN.md
-- "Settings"), one list per book. Each book starts with today's four (Mains, Sides, Desserts,
-- More Recipes), in the same order and colors, so nothing on the site changes until someone edits
-- them. Recipes keep storing the category's slug, which never changes when a category is renamed,
-- so links like /library?category=mains keep working.
--
-- The rule that a recipe's category is one of the fixed four is dropped. Writes go through the
-- save-recipe Edge Function (category-save, category-reorder, category-delete) with the book's write
-- key; everyone can read. The deployed site keeps working before and after this runs.
-- Undo with 006_categories_rollback.sql.

begin;

create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  book       text not null check (book in ('ramiya', 'jay')),
  slug       text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name       text not null check (length(trim(name)) between 1 and 30),
  -- One of the tested tab colors (CATEGORY_COLORS in src/lib/book.ts)
  color      text not null check (color in ('mustard', 'orange', 'pink', 'blue', 'mint', 'green', 'lilac', 'sand')),
  position   integer not null default 0,
  created_at timestamptz not null default now(),
  unique (book, slug)
);
create unique index categories_book_name_idx on public.categories (book, lower(trim(name)));
create index categories_book_position_idx on public.categories (book, position);

insert into public.categories (book, slug, name, color, position)
select b.book, c.slug, c.name, c.color, c.position
from (values ('ramiya'), ('jay')) as b(book)
cross join (values ('mains', 'Mains', 'mustard', 0),
                   ('sides', 'Sides', 'orange', 1),
                   ('desserts', 'Desserts', 'pink', 2),
                   ('more', 'More Recipes', 'blue', 3)) as c(slug, name, color, position);

alter table public.categories enable row level security;
create policy "public read" on public.categories for select to anon, authenticated using (true);
revoke insert, update, delete, truncate on public.categories from anon, authenticated;

-- A recipe's category is now any slug in its book's list (checked by the website and save-recipe).
alter table public.recipes drop constraint if exists recipes_category_check;

-- ---------------------------------------------------------------- category_save
-- Adds a category (no id) at the end of the list, or renames / recolors one. A new category's slug
-- comes from its name ("Breakfast" -> breakfast, breakfast-2 if taken) and never changes after.
create function public.category_save(b text, payload jsonb)
returns public.categories
language plpgsql
set search_path = public
as $$
declare
  cid   uuid := (payload ->> 'id')::uuid;
  nm    text := trim(coalesce(payload ->> 'name', ''));
  col   text := payload ->> 'color';
  base  text;
  s     text;
  n     integer := 1;
  c     categories;
begin
  if nm = '' then raise exception 'Give the category a name.'; end if;
  if length(nm) > 30 then raise exception 'Keep the name to 30 letters or fewer.'; end if;
  if exists (select 1 from categories where book = b and lower(trim(name)) = lower(nm) and id is distinct from cid) then
    raise exception 'There''s already a category called %.', nm;
  end if;

  if cid is null then
    if (select count(*) from categories where book = b) >= 8 then
      raise exception 'A book can have up to 8 categories.';
    end if;
    base := coalesce(nullif(slugify(nm), ''), 'category');
    s := base;
    while exists (select 1 from categories where book = b and slug = s) loop
      n := n + 1;
      s := base || '-' || n;
    end loop;
    insert into categories (book, slug, name, color, position)
    values (b, s, nm, col, coalesce((select max(position) + 1 from categories where book = b), 0))
    returning * into c;
  else
    update categories set name = nm, color = col where id = cid and book = b returning * into c;
    if c.id is null then raise exception 'That category isn''t in this book.'; end if;
  end if;
  return c;
end;
$$;

-- ---------------------------------------------------------------- category_reorder
-- The book's categories in a new order: `ids` must be exactly this book's categories.
create function public.category_reorder(b text, ids uuid[])
returns void
language plpgsql
set search_path = public
as $$
begin
  if (select count(*) from categories where book = b) <> cardinality(ids)
     or (select count(*) from categories where book = b and id = any(ids)) <> cardinality(ids) then
    raise exception 'The list of categories changed. Reload and try again.';
  end if;
  update categories c set position = o.ord - 1
  from unnest(ids) with ordinality as o(id, ord)
  where c.id = o.id and c.book = b;
end;
$$;

-- ---------------------------------------------------------------- category_delete
-- Moves the category's recipes (deleted ones too, so a restore lands somewhere real) into another
-- category of the same book, then deletes it. The last category can't be deleted.
create function public.category_delete(b text, cid uuid, move_to uuid)
returns integer
language plpgsql
set search_path = public
as $$
declare
  old_slug text;
  new_slug text;
  moved    integer;
begin
  select slug into old_slug from categories where id = cid and book = b;
  if old_slug is null then raise exception 'That category isn''t in this book.'; end if;
  select slug into new_slug from categories where id = move_to and book = b and id <> cid;
  if new_slug is null then raise exception 'Pick another category to move its recipes to.'; end if;

  update recipes set category = new_slug where book = b and category = old_slug;
  get diagnostics moved = row_count;
  delete from categories where id = cid;
  return moved;
end;
$$;

-- Only the service role (the Edge Function) may call the write functions.
revoke execute on function public.category_save(text, jsonb) from public, anon, authenticated;
revoke execute on function public.category_reorder(text, uuid[]) from public, anon, authenticated;
revoke execute on function public.category_delete(text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.category_save(text, jsonb) to service_role;
grant execute on function public.category_reorder(text, uuid[]) to service_role;
grant execute on function public.category_delete(text, uuid, uuid) to service_role;

-- Live updates (migration 003): other open devices refresh when categories change.
alter publication supabase_realtime add table public.categories;

commit;
