-- T-039: allow public meme/battle media served from Cloudflare R2 (https://img.thememes.net/)
-- as a second origin next to our own Supabase Storage `memes` bucket. Same keys, same rules:
-- still no '..', no whitespace, and share-cards/ is never a valid media URL.
-- Apply only with Cormac's go (production migration).

begin;

alter table public.memes drop constraint if exists memes_image_url_own_storage_check;
alter table public.memes drop constraint if exists memes_poster_url_own_storage_check;
alter table public.memes drop constraint if exists memes_base_image_url_own_storage_check;

alter table public.memes
  add constraint memes_image_url_own_storage_check
  check (
    image_url ~ '^(/seed/|https://otvvphmjojqyjaznjzyo\.supabase\.co/storage/v1/object/public/memes/|https://img\.thememes\.net/)[^\s]+$'
    and image_url !~ '^https://img\.thememes\.net/share-cards/'
    and position('..' in image_url) = 0
  ) not valid;

alter table public.memes
  add constraint memes_poster_url_own_storage_check
  check (
    poster_url is null
    or (
      poster_url ~ '^(/seed/|https://otvvphmjojqyjaznjzyo\.supabase\.co/storage/v1/object/public/memes/|https://img\.thememes\.net/)[^\s]+$'
      and poster_url !~ '^https://img\.thememes\.net/share-cards/'
      and position('..' in poster_url) = 0
    )
  ) not valid;

alter table public.memes
  add constraint memes_base_image_url_own_storage_check
  check (
    base_image_url is null
    or (
      base_image_url ~ '^(/seed/|https://otvvphmjojqyjaznjzyo\.supabase\.co/storage/v1/object/public/memes/|https://img\.thememes\.net/)[^\s]+$'
      and base_image_url !~ '^https://img\.thememes\.net/share-cards/'
      and position('..' in base_image_url) = 0
    )
  ) not valid;

-- The battles.image_url check was declared inline (default name battles_image_url_check).
alter table public.battles drop constraint if exists battles_image_url_check;
alter table public.battles
  add constraint battles_image_url_check
  check (
    image_url ~ '^/seed/[a-z0-9-]+\.webp$'
    or image_url ~ '^https://otvvphmjojqyjaznjzyo\.supabase\.co/storage/v1/object/public/memes/battles/[a-z0-9-]+\.webp$'
    or image_url ~ '^https://img\.thememes\.net/battles/[a-z0-9-]+\.webp$'
  ) not valid;

-- Every existing row already met the stricter old rules, so validating is safe and cheap.
alter table public.memes validate constraint memes_image_url_own_storage_check;
alter table public.memes validate constraint memes_poster_url_own_storage_check;
alter table public.memes validate constraint memes_base_image_url_own_storage_check;
alter table public.battles validate constraint battles_image_url_check;

commit;
