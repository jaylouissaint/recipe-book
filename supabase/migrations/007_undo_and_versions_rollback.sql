-- Undoes 007_undo_and_versions.sql: earlier versions, the deleted-category memory and the save-error
-- log are dropped (their contents are lost); category_delete goes back to 006's version. Recipes,
-- categories and everything else stay as they are. Deploy the matching save-recipe afterwards
-- (git history), or saves will fail.

begin;

drop function if exists public.backup_restore_category(text, jsonb);
drop function if exists public.backup_restore_recipe(text, jsonb);
drop function if exists public.log_save_error(text, text, integer, text);
drop table if exists public.save_errors;
drop function if exists public.category_undelete(text, uuid);
drop table if exists public.deleted_categories;
drop function if exists public.restore_recipe(text, uuid);
drop function if exists public.recipe_version_restore(text, uuid);
drop function if exists public.save_recipe_versioned(jsonb);
drop function if exists public.keep_recipe_version(uuid);
drop table if exists public.recipe_versions;
drop function if exists public.recipe_payload(uuid);
drop function if exists public.schema_version();

create or replace function public.category_delete(b text, cid uuid, move_to uuid)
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

commit;
