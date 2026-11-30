-- Rollback for 006_categories: back to the fixed four categories.
-- Recipes in a category that isn't one of the four (one added in Settings) move to More Recipes,
-- so the old rule can come back. Renames and colors are forgotten (the code's names return).
-- Run this before deploying the previous website, or the site falls back to the four by itself.

begin;

alter publication supabase_realtime drop table public.categories;

drop function public.category_save(text, jsonb);
drop function public.category_reorder(text, uuid[]);
drop function public.category_delete(text, uuid, uuid);

update public.recipes set category = 'more' where category not in ('mains', 'sides', 'desserts', 'more');
alter table public.recipes add constraint recipes_category_check
  check (category in ('mains', 'sides', 'desserts', 'more'));

drop table public.categories;

commit;
