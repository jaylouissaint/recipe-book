-- 007_undo_and_versions
-- Undo and earlier versions (docs/DESIGN.md "Undo and earlier versions"), a log of failed saves, and
-- a version number the website and `npm run deploy` check (docs/HANDOFF.md "Deploying").
--
-- - recipe_versions: every save through save-recipe first keeps the recipe as it was, the last 5 per
--   recipe. "Earlier versions" on a recipe lists them and Restore puts one back (which keeps the copy
--   it replaces, so a restore can be undone too). Everyone can read them, like the recipes.
-- - restore_recipe: undoes a delete (recipes are only ever hidden by delete_recipe).
-- - deleted_categories: category_delete now remembers the category and which recipes it moved, so
--   category_undelete can put both back. Only the Edge Function reads it.
-- - save_errors: save-recipe records what went wrong (never a key), the last 50 per book, shown in
--   Account on an unlocked device.
-- - schema_version(): 7. Everyone can call it.
-- - backup_restore_recipe / backup_restore_category: `npm run restore` (scripts/restore.mjs) puts a
--   backup back, keeping ids, addresses and times cooked.
--
-- The deployed site keeps working before and after this runs. Undo with 007_undo_and_versions_rollback.sql.

begin;

create function public.schema_version()
returns integer
language sql
immutable
as $$ select 7 $$;
grant execute on function public.schema_version() to anon, authenticated, service_role;

-- ---------------------------------------------------------------- recipe as a save payload
-- The recipe in the shape save_recipe takes (and src/lib/payload.ts sends), children included.
create function public.recipe_payload(rid uuid)
returns jsonb
language sql
stable
set search_path = public
as $$
  select jsonb_build_object(
    'id', r.id, 'book', r.book, 'slug', r.slug, 'title', r.title,
    'servings', r.servings, 'prepMin', r.prep_min, 'cookMin', r.cook_min,
    'category', r.category, 'tags', to_jsonb(r.tags), 'notes', coalesce(r.notes, ''),
    'source', r.source, 'originalFilePath', r.original_file_path, 'handwritingPath', r.handwriting_path,
    'author', coalesce(r.author, ''), 'sourceName', coalesce(r.source_name, ''), 'sourceUrl', coalesce(r.source_url, ''),
    'photoPath', r.photo_path, 'description', coalesce(r.description, ''), 'imported', r.imported,
    'ingredientGroups', coalesce((
      select jsonb_agg(jsonb_build_object('name', g.name, 'items', coalesce((
               select jsonb_agg(jsonb_build_object('quantity', i.quantity, 'unit', i.unit, 'item', i.item) order by i.position)
               from ingredients i where i.group_id = g.id), '[]')) order by g.position)
      from ingredient_groups g where g.recipe_id = r.id), '[]'),
    'stepGroups', coalesce((
      select jsonb_agg(jsonb_build_object('title', g.title, 'steps', coalesce((
               select jsonb_agg(s.text order by s.position) from steps s where s.group_id = g.id), '[]')) order by g.position)
      from step_groups g where g.recipe_id = r.id), '[]')
  )
  from recipes r where r.id = rid;
$$;

-- ---------------------------------------------------------------- earlier versions
create table public.recipe_versions (
  id        uuid primary key default gen_random_uuid(),
  seq       bigint generated always as identity,  -- breaks ties between saves in the same instant
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  book      text not null check (book in ('ramiya', 'jay')),
  saved_at  timestamptz not null default clock_timestamp(),  -- when this copy was replaced
  data      jsonb not null                        -- recipe_payload() as it was
);
create index recipe_versions_recipe_idx on public.recipe_versions (recipe_id, seq desc);

alter table public.recipe_versions enable row level security;
create policy "public read" on public.recipe_versions for select to anon, authenticated using (true);
grant select on public.recipe_versions to anon, authenticated;
revoke insert, update, delete, truncate on public.recipe_versions from anon, authenticated;

-- Keeps the recipe as it is now (unless the newest copy is already the same), then the 5 newest.
create function public.keep_recipe_version(rid uuid)
returns void
language plpgsql
set search_path = public
as $$
declare
  now_data jsonb := recipe_payload(rid);
  bk       text;
begin
  if now_data is null then return; end if;  -- a new recipe has no earlier version
  bk := now_data ->> 'book';
  if now_data is distinct from (select data from recipe_versions where recipe_id = rid order by seq desc limit 1) then
    insert into recipe_versions (recipe_id, book, data) values (rid, bk, now_data);
  end if;
  delete from recipe_versions
  where recipe_id = rid
    and id not in (select id from recipe_versions where recipe_id = rid order by seq desc limit 5);
end;
$$;

-- What save-recipe's "save" calls now: keep the old copy, then save.
create function public.save_recipe_versioned(payload jsonb)
returns public.recipes
language plpgsql
set search_path = public
as $$
declare
  rid uuid := (payload ->> 'id')::uuid;
begin
  if rid is not null then
    perform keep_recipe_version(rid);
  end if;
  return save_recipe(payload);
end;
$$;

-- Puts an earlier version back (keeping today's address); the copy it replaces is kept.
create function public.recipe_version_restore(b text, vid uuid)
returns public.recipes
language plpgsql
set search_path = public
as $$
declare
  v recipe_versions;
begin
  select * into v from recipe_versions where id = vid and book = b;
  if v.id is null then raise exception 'That version isn''t in this book any more.'; end if;
  return save_recipe_versioned((v.data - 'slug') || jsonb_build_object('id', v.recipe_id, 'book', b));
end;
$$;

-- ---------------------------------------------------------------- undo a delete
create function public.restore_recipe(b text, rid uuid)
returns public.recipes
language plpgsql
set search_path = public
as $$
declare
  r recipes;
begin
  update recipes set deleted_at = null where id = rid and book = b returning * into r;
  if r.id is null then raise exception 'That recipe isn''t in this book.'; end if;
  return r;
end;
$$;

-- ---------------------------------------------------------------- undo a category delete
create table public.deleted_categories (
  id         uuid primary key,             -- the category's own id
  book       text not null,
  slug       text not null,
  name       text not null,
  color      text not null,
  position   integer not null,
  moved_to   text not null,                -- the slug its recipes went to
  recipe_ids uuid[] not null default '{}', -- the recipes that moved
  deleted_at timestamptz not null default now()
);
alter table public.deleted_categories enable row level security;  -- no policies: Edge Function only
revoke all on public.deleted_categories from anon, authenticated;

create or replace function public.category_delete(b text, cid uuid, move_to uuid)
returns integer
language plpgsql
set search_path = public
as $$
declare
  c        categories;
  new_slug text;
  ids      uuid[];
begin
  select * into c from categories where id = cid and book = b;
  if c.id is null then raise exception 'That category isn''t in this book.'; end if;
  select slug into new_slug from categories where id = move_to and book = b and id <> cid;
  if new_slug is null then raise exception 'Pick another category to move its recipes to.'; end if;

  with moved as (
    update recipes set category = new_slug where book = b and category = c.slug returning id
  )
  select coalesce(array_agg(id), '{}') into ids from moved;

  insert into deleted_categories (id, book, slug, name, color, position, moved_to, recipe_ids)
  values (c.id, b, c.slug, c.name, c.color, c.position, new_slug, ids)
  on conflict (id) do update set deleted_at = now(), moved_to = excluded.moved_to, recipe_ids = excluded.recipe_ids;
  -- Remember the 10 most recent per book.
  delete from deleted_categories
  where book = b and id not in (select id from deleted_categories where book = b order by deleted_at desc limit 10);

  delete from categories where id = cid;
  return cardinality(ids);
end;
$$;

-- Puts a deleted category back in its place, and moves back the recipes that are still where it
-- sent them. Returns how many moved back.
create function public.category_undelete(b text, cid uuid)
returns integer
language plpgsql
set search_path = public
as $$
declare
  d     deleted_categories;
  back  integer;
begin
  select * into d from deleted_categories where id = cid and book = b;
  if d.id is null then raise exception 'That category can''t be brought back any more.'; end if;
  if (select count(*) from categories where book = b) >= 8 then
    raise exception 'A book can have up to 8 categories. Delete one first.';
  end if;
  if exists (select 1 from categories where book = b and (slug = d.slug or lower(trim(name)) = lower(trim(d.name)))) then
    raise exception 'There''s already a category called %.', d.name;
  end if;

  update categories set position = position + 1 where book = b and position >= d.position;
  insert into categories (id, book, slug, name, color, position) values (d.id, b, d.slug, d.name, d.color, d.position);
  update recipes set category = d.slug where book = b and id = any(d.recipe_ids) and category = d.moved_to;
  get diagnostics back = row_count;
  delete from deleted_categories where id = cid;
  return back;
end;
$$;

-- ---------------------------------------------------------------- failed saves
create table public.save_errors (
  id      bigint generated always as identity primary key,
  at      timestamptz not null default now(),
  book    text not null,
  action  text not null,
  status  integer not null,
  message text not null
);
alter table public.save_errors enable row level security;  -- no policies: Edge Function only
revoke all on public.save_errors from anon, authenticated;

create function public.log_save_error(b text, act text, code integer, msg text)
returns void
language sql
set search_path = public
as $$
  insert into save_errors (book, action, status, message) values (b, left(coalesce(act, '?'), 40), code, left(msg, 500));
  delete from save_errors
  where book = b and id not in (select id from save_errors where book = b order by id desc limit 50);
$$;

-- ---------------------------------------------------------------- putting a backup back
-- A recipe from a backup (scripts/restore.mjs): its id, address, times cooked, dates and whether it
-- was deleted, as they were. A recipe it replaces is kept as an earlier version first.
create function public.backup_restore_recipe(b text, payload jsonb)
returns public.recipes
language plpgsql
set search_path = public
as $$
declare
  r recipes;
begin
  if exists (select 1 from recipes where id = (payload ->> 'id')::uuid and book <> b) then
    raise exception 'that recipe is in the other book';
  end if;
  perform keep_recipe_version((payload ->> 'id')::uuid);
  perform save_recipe(payload || jsonb_build_object('book', b));
  update recipes set
    times_cooked   = coalesce((payload ->> 'timesCooked')::integer, times_cooked),
    last_cooked_at = (payload ->> 'lastCookedAt')::timestamptz,
    created_at     = coalesce((payload ->> 'createdAt')::timestamptz, created_at),
    deleted_at     = (payload ->> 'deletedAt')::timestamptz
  where id = (payload ->> 'id')::uuid
  returning * into r;
  return r;
end;
$$;

-- A category from a backup, unless the book already has that slug. Returns whether it was added.
create function public.backup_restore_category(b text, c jsonb)
returns boolean
language plpgsql
set search_path = public
as $$
begin
  if exists (select 1 from categories where book = b and slug = c ->> 'slug') then return false; end if;
  if exists (select 1 from categories where book = b and lower(trim(name)) = lower(trim(c ->> 'name'))) then return false; end if;
  if (select count(*) from categories where book = b) >= 8 then return false; end if;
  insert into categories (book, slug, name, color, position)
  values (b, c ->> 'slug', c ->> 'name', c ->> 'color', coalesce((c ->> 'position')::integer, 0));
  return true;
end;
$$;

-- Only the service role (the Edge Function) may call the write functions.
do $$
declare f text;
begin
  foreach f in array array[
    'recipe_payload(uuid)', 'keep_recipe_version(uuid)', 'save_recipe_versioned(jsonb)',
    'recipe_version_restore(text, uuid)', 'restore_recipe(text, uuid)', 'category_undelete(text, uuid)',
    'log_save_error(text, text, integer, text)', 'backup_restore_recipe(text, jsonb)', 'backup_restore_category(text, jsonb)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
-- create or replace kept category_delete's grants (service role only).

commit;
