-- T-042 (D-015, 30 Nov 2026): keep reported CSEA material and data as SI 2026/268 reg. 8 requires.
-- NOT applied yet: needs QA, legal sign-off and Cormac's go. Apply BEFORE deploying the moderate,
-- publish-meme, delete-account and csea-evidence Edge Functions from the same branch.
--
--   1. `evidence` bucket: private, default-deny (restrictive policy). Service role only; no
--      preview path and no moderator read.
--   2. csea_cases / csea_snapshots / preservation_files: RLS on, no policies, no grants to
--      anon or authenticated. The owner reads them in the Supabase dashboard.
--   3. Every moderation_incidents row opens a case (trigger) and snapshots the reg. 8(2) data we
--      hold for the 2 weeks before upload, in the same transaction.
--   4. Retention: 1 year from the date the NCA report is sent (can be extended, never shortened);
--      the NCA reference is kept 5 years from issue. Unreported cases never expire.
--   5. Legal hold: deletes of held accounts and content are refused by the database itself.
--   6. Expiry helpers, shipped DISABLED (csea_settings.expiry_enabled = false, no cron job).

-- Give up rather than queue behind live traffic (nothing is half-applied: one transaction).
set local lock_timeout = '5s';

-- 1. Private evidence bucket ------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidence', 'evidence', false, 26214400, null)
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = null;

-- Restrictive: even a future over-broad permissive policy cannot open these buckets. The service
-- role bypasses RLS.
-- (Browser uploads use server-signed URLs, which the Storage API writes without RLS: quarantine has
-- never had an INSERT policy.)
drop policy if exists "Evidence bucket is service role only" on storage.objects;
drop policy if exists "Evidence and quarantine buckets are service role only" on storage.objects;
create policy "Evidence and quarantine buckets are service role only"
  on storage.objects as restrictive for all
  to anon, authenticated
  using (bucket_id not in ('evidence', 'quarantine'))
  with check (bucket_id not in ('evidence', 'quarantine'));

-- 2. Tables -----------------------------------------------------------------------------------
create table if not exists public.csea_settings (
  id smallint primary key default 1 check (id = 1),
  expiry_enabled boolean not null default false
);
insert into public.csea_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.csea_cases (
  id uuid primary key default gen_random_uuid(),
  incident_id bigint not null unique references public.moderation_incidents (id) on delete restrict,
  status text not null default 'open' check (status in ('open', 'reported', 'closed_no_report')),
  -- Deliberately no foreign keys to the content or account: the record must outlive them.
  subject_user_id uuid,
  meme_id uuid,
  comment_id uuid,
  battle_entry_id uuid,
  uploaded_at timestamptz not null,
  content_sha256 text,
  content_phash text,
  content jsonb,                       -- the detected post as it was (text, title, overlay, row)
  detection jsonb,                     -- what was used to judge it
  report_info jsonb,                   -- what was sent to the NCA
  report_sent_on date,
  nca_reference text check (nca_reference is null or char_length(nca_reference) <= 200),
  nca_reference_issued_on date,
  retain_until date,                   -- null = not reported = never auto-deleted
  reference_retain_until date,
  snapshot_status text not null default 'pending' check (snapshot_status in ('pending', 'complete', 'partial', 'failed')),
  user_files_status text not null default 'pending' check (user_files_status in ('pending', 'complete', 'partial')),
  closed_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  purged_at timestamptz,
  constraint csea_cases_reported check (status <> 'reported' or (report_sent_on is not null and retain_until is not null))
);
create index if not exists csea_cases_subject_idx on public.csea_cases (subject_user_id);
create index if not exists csea_cases_meme_idx on public.csea_cases (meme_id);
create index if not exists csea_cases_comment_idx on public.csea_cases (comment_id);
create index if not exists csea_cases_entry_idx on public.csea_cases (battle_entry_id);

create table if not exists public.csea_snapshots (
  id bigint generated always as identity primary key,
  case_id uuid not null references public.csea_cases (id) on delete restrict,
  window_from timestamptz not null,
  window_to timestamptz not null,
  data jsonb not null,
  gaps jsonb not null default '[]'::jsonb,
  captured_at timestamptz not null default now()
);
create index if not exists csea_snapshots_case_idx on public.csea_snapshots (case_id);

-- One row per file kept for a case, plus ordinary removals whose archive went wrong (case_id null).
create table if not exists public.preservation_files (
  id bigint generated always as identity primary key,
  case_id uuid references public.csea_cases (id) on delete restrict,
  meme_id uuid,
  subject_user_id uuid,                -- only when no case could be opened: who the file came from
  role text not null,
  source_bucket text not null,
  source_key text not null,
  status text not null check (status in ('stored', 'withheld', 'failed', 'delete_failed', 'missing', 'resolved', 'purged')),
  bucket text,                         -- where the kept copy is now
  path text,
  backend text check (backend is null or backend in ('supabase', 'r2')),
  sha256 text,
  size_bytes bigint,
  content_type text,
  error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists preservation_files_case_idx on public.preservation_files (case_id);
create index if not exists preservation_files_subject_idx on public.preservation_files (subject_user_id) where case_id is null;
-- case_id null + status 'failed' + subject_user_id = a refused upload whose case did not open. Owner:
-- open one (csea_open_publish_case), set case_id on the rows, then run the preservation retry.

-- People who asked for deletion while a hold was on: the owner finishes these when it lifts.
create table if not exists public.held_account_deletions (
  user_id uuid primary key,
  requested_at timestamptz not null default now()
);

do $$
declare
  t text;
begin
  foreach t in array array['csea_settings', 'csea_cases', 'csea_snapshots', 'preservation_files', 'held_account_deletions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated, service_role', t);
    execute format('grant select on table public.%I to service_role', t);
  end loop;
end
$$;
-- The service role cannot delete these rows, rewrite a snapshot or flip the expiry switch.
grant update on table public.csea_cases to service_role;
grant insert, update on table public.preservation_files, public.held_account_deletions to service_role;

-- 3. Retention rules ----------------------------------------------------------------------------
create or replace function public.csea_today()
returns date language sql stable set search_path = ''
as $$ select (now() at time zone 'Europe/London')::date $$;

create or replace function public.tg_csea_case_retention()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_purging boolean := coalesce(current_setting('tm.csea_purge', true), '') = 'on';
begin
  if new.report_sent_on > public.csea_today() or new.nca_reference_issued_on > public.csea_today() then
    raise exception 'csea_date_in_future';
  end if;
  if tg_op = 'UPDATE' and not v_purging then
    if old.report_sent_on is not null and new.report_sent_on is null then
      raise exception 'csea_report_date_cannot_be_cleared';
    end if;
    if old.status = 'reported' and new.status <> 'reported' then
      raise exception 'csea_reported_case_cannot_be_reopened';
    end if;
    if old.nca_reference is not null and nullif(btrim(new.nca_reference), '') is null then
      raise exception 'csea_reference_cannot_be_cleared';
    end if;
    if old.nca_reference_issued_on is not null and new.nca_reference_issued_on is null then
      raise exception 'csea_reference_date_cannot_be_cleared';
    end if;
    if new.incident_id <> old.incident_id
       or new.subject_user_id is distinct from old.subject_user_id
       or new.purged_at is distinct from old.purged_at then
      raise exception 'csea_record_protected';
    end if;
  end if;
  if new.report_sent_on is null then
    new.retain_until := null; -- not reported: no expiry at all
  else
    -- Editable to extend; a shorter value is silently lifted back (never shortened).
    new.retain_until := greatest(
      new.retain_until,
      (new.report_sent_on + interval '1 year')::date,
      case when tg_op = 'UPDATE' then old.retain_until end
    );
  end if;
  if new.nca_reference_issued_on is not null then
    new.reference_retain_until := greatest(
      new.reference_retain_until,
      (new.nca_reference_issued_on + interval '5 years')::date,
      case when tg_op = 'UPDATE' then old.reference_retain_until end
    );
  end if;
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists csea_case_retention on public.csea_cases;
create trigger csea_case_retention before insert or update on public.csea_cases
  for each row execute function public.tg_csea_case_retention();

-- Nothing here is deletable by accident, even from the SQL editor.
create or replace function public.tg_csea_no_delete()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if coalesce(current_setting('tm.csea_purge', true), '') <> 'on' then
    raise exception 'csea_record_protected';
  end if;
  if tg_op = 'TRUNCATE' then return null; end if;
  return old;
end;
$$;
do $$
declare
  t text;
begin
  foreach t in array array['csea_cases', 'csea_snapshots', 'preservation_files'] loop
    execute format('drop trigger if exists csea_no_delete on public.%I', t);
    execute format('create trigger csea_no_delete before delete on public.%I for each row execute function public.tg_csea_no_delete()', t);
    execute format('drop trigger if exists csea_no_truncate on public.%I', t);
    execute format('create trigger csea_no_truncate before truncate on public.%I for each statement execute function public.tg_csea_no_delete()', t);
  end loop;
end
$$;

-- 4. Reg. 8(2) snapshot ---------------------------------------------------------------------------
-- We hold no geolocation and no private messages. Each section is captured on its own, so a missing
-- table or grant is recorded as a gap (name + SQLSTATE only) instead of losing the rest.
-- Reports made BY the account, and who reported it, are deliberately left out (legal, B3).
-- p_quick (the automatic run, inside the moderator's own transaction): skips the auth log, which has no
-- index on the account, and stops starting sections after 2 seconds. A statement timeout (57014) is not
-- part of OTHERS, so it is caught by name: a slow snapshot must never undo hiding or removing a post.
-- Anything skipped is a 'deferred' gap and the case stays 'partial'; the Edge Functions then run the full
-- version in a transaction of its own, which only fetches the sections still missing.
create or replace function public.csea_snapshot_run(p_case uuid, p_quick boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.csea_cases%rowtype;
  v_from timestamptz;
  v_to timestamptz;
  v_data jsonb := '{}'::jsonb;
  v_gaps jsonb := '[]'::jsonb;
  v_rows jsonb;
  v_status text;
  v_have text[];
  v_start timestamptz := clock_timestamp();
  v_stop boolean := false;
  s record;
begin
  select * into c from public.csea_cases where id = p_case;
  if c.id is null or c.purged_at is not null then return 'not_found'; end if;
  v_to := c.uploaded_at;
  v_from := v_to - interval '14 days';
  select coalesce(array_agg(k), '{}') into v_have
  from public.csea_snapshots n, jsonb_object_keys(n.data) k where n.case_id = p_case;
  if c.subject_user_id is null then
    v_data := '{"no_account":true}'::jsonb;
  else
    for s in
      select * from (values
        -- account and communications data
        ('account', 'select id, email, phone, created_at, last_sign_in_at, confirmed_at, is_anonymous, raw_app_meta_data, raw_user_meta_data from auth.users where id = $1'),
        ('identities', 'select provider, identity_data, created_at, last_sign_in_at from auth.identities where user_id = $1'),
        ('sessions', 'select created_at, updated_at, refreshed_at, host(ip) as ip, user_agent from auth.sessions where user_id = $1 and created_at <= $3 and coalesce(updated_at, created_at) >= $2'),
        ('auth_events', 'select created_at, ip_address, payload from auth.audit_log_entries where (payload::jsonb ->> ''actor_id'') = $1::text and created_at between $2 and $3'),
        ('profile', 'select * from public.profiles where id = $1'),
        ('rate_limit_events', 'select * from public.rate_limit_events where user_id = $1 and action <> ''report'' and created_at between $2 and $3'),
        ('upload_rejections', 'select * from public.upload_rejections where user_id = $1 and created_at between $2 and $3'),
        ('activity', 'select * from public.daily_activity_log where user_id = $1 and created_at between $2 and $3'),
        -- the account's files (rows; the files themselves are copied by the Edge Functions),
        -- messages and public comments
        ('memes', 'select * from public.memes where user_id = $1 and created_at between $2 and $3'),
        ('comments', 'select * from public.comments where user_id = $1 and created_at between $2 and $3'),
        ('battle_entries', 'select * from public.caption_battle_entries where user_id = $1 and created_at <= $3 and updated_at >= $2'),
        -- connections (including attempted contact)
        ('follows', 'select * from public.follows where follower_id = $1 and created_at <= $3'),
        ('followed_by', 'select f.* from public.follows f join public.profiles p on lower(p.username) = f.followed_handle where p.id = $1 and f.created_at <= $3'),
        ('votes', 'select * from public.votes where user_id = $1 and updated_at >= $2 and created_at <= $3'),
        ('reactions', 'select * from public.reactions where user_id = $1 and updated_at >= $2 and created_at <= $3'),
        ('battle_votes', 'select * from public.caption_battle_votes where user_id = $1 and updated_at >= $2 and created_at <= $3'),
        ('comments_received', 'select k.* from public.comments k join public.memes m on m.id = k.meme_id where m.user_id = $1 and k.created_at between $2 and $3'),
        ('notifications', 'select * from public.notifications where (actor_id = $1 or recipient_id = $1) and created_at between $2 and $3')
      ) as q(section, body)
    loop
      continue when s.section = any (v_have);
      if p_quick and (v_stop or s.section = 'auth_events' or clock_timestamp() - v_start > interval '2 seconds') then
        v_gaps := v_gaps || jsonb_build_object('section', s.section, 'code', 'deferred');
        continue;
      end if;
      begin
        execute 'select coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) from (' || s.body || ') t'
          into v_rows using c.subject_user_id, v_from, v_to;
        v_data := v_data || jsonb_build_object(s.section, v_rows);
      exception when query_canceled or others then
        v_gaps := v_gaps || jsonb_build_object('section', s.section, 'code', sqlstate);
        if sqlstate = '57014' then v_stop := true; end if;
      end;
    end loop;
    v_data := v_data || jsonb_build_object('not_held', jsonb_build_array('geolocation', 'private_messages'));
  end if;
  insert into public.csea_snapshots (case_id, window_from, window_to, data, gaps)
  values (p_case, v_from, v_to, v_data, v_gaps);
  v_status := case when v_gaps = '[]'::jsonb then 'complete' else 'partial' end;
  update public.csea_cases set snapshot_status = v_status where id = p_case;
  return v_status;
end;
$$;

create or replace function public.csea_capture_snapshot(p_case uuid)
returns text
language plpgsql
security definer
set search_path = ''
set statement_timeout = '60s'
as $$
begin
  return public.csea_snapshot_run(p_case, false);
end;
$$;

-- 5. Open a case for an incident (trigger, so no code path can forget it) ----------------------------
create or replace function public.csea_open_case(p_incident bigint)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  i public.moderation_incidents%rowtype;
  v_case uuid;
  v_meme uuid;
  v_comment uuid;
  v_entry uuid;
  v_content jsonb;
  v_uploaded timestamptz;
begin
  select id into v_case from public.csea_cases where incident_id = p_incident;
  if v_case is not null then return v_case; end if;
  select * into i from public.moderation_incidents where id = p_incident;
  if i.id is null then return null; end if;
  if i.provider in ('user_report', 'moderator') then
    v_meme := (i.categories ->> 'meme_id')::uuid;
    v_comment := (i.categories ->> 'comment_id')::uuid;
    v_entry := (i.categories ->> 'battle_entry_id')::uuid;
  end if;
  if v_meme is not null then
    select to_jsonb(m), m.created_at into v_content, v_uploaded from public.memes m where m.id = v_meme;
  elsif v_comment is not null then
    select to_jsonb(k), k.created_at into v_content, v_uploaded from public.comments k where k.id = v_comment;
  elsif v_entry is not null then
    select to_jsonb(e), e.updated_at into v_content, v_uploaded from public.caption_battle_entries e where e.id = v_entry;
  elsif i.kind = 'reported_child_profile' then
    select to_jsonb(p) into v_content from public.profiles p where p.id = i.user_id;
  end if;

  insert into public.csea_cases (
    incident_id, subject_user_id, meme_id, comment_id, battle_entry_id, uploaded_at,
    content_sha256, content_phash, content, detection
  )
  values (
    i.id, i.user_id, v_meme, v_comment, v_entry, coalesce(v_uploaded, i.created_at),
    i.sha256, i.phash, v_content,
    jsonb_build_object(
      'kind', i.kind, 'provider', i.provider, 'categories', i.categories, 'detected_at', i.created_at,
      'reports', (
        select coalesce(jsonb_agg(to_jsonb(r) - 'reporter_id'), '[]'::jsonb) from public.reports r
        where (v_meme is not null and r.meme_id = v_meme) or (v_comment is not null and r.comment_id = v_comment)
      ),
      'content_reports', (
        select coalesce(jsonb_agg(to_jsonb(r) - 'reporter_id'), '[]'::jsonb) from public.content_reports r
        where (v_entry is not null and r.battle_entry_id = v_entry)
           or (i.kind = 'reported_child_profile' and lower(r.reported_handle) = lower(i.categories ->> 'reported_handle'))
      ),
      'actions', (
        select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb) from public.moderation_actions a
        where (v_meme is not null and a.meme_id = v_meme)
           or (v_comment is not null and a.comment_id = v_comment)
           or (v_entry is not null and a.battle_entry_id = v_entry)
      )
    )
  )
  returning id into v_case;

  begin
    perform public.csea_snapshot_run(v_case, true);
  exception when query_canceled or others then
    -- The case and the hold stand; the snapshot can be retried (csea-evidence function).
    update public.csea_cases set snapshot_status = 'failed' where id = v_case;
    begin
      perform public.moderation_instant_alert(
        format('⚠️ Child-safety case %s: the account snapshot failed. Owner: run the preservation retry.', v_case)
      );
    exception when others then
      null;
    end;
  end;
  return v_case;
end;
$$;

create or replace function public.tg_csea_incident_case()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  perform public.csea_open_case(new.id);
  return new;
end;
$$;
drop trigger if exists csea_incident_case on public.moderation_incidents;
create trigger csea_incident_case after insert on public.moderation_incidents
  for each row execute function public.tg_csea_incident_case();

-- publish-meme: incident + case + the refused post's own text, in one transaction.
create or replace function public.csea_open_publish_case(
  p_user uuid, p_sha256 text, p_phash text, p_provider text, p_categories jsonb, p_content jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_incident bigint;
  v_case uuid;
begin
  insert into public.moderation_incidents (kind, user_id, sha256, phash, provider, categories)
  values ('suspected_csam', p_user, p_sha256, p_phash, p_provider, p_categories)
  returning id into v_incident;
  v_case := public.csea_open_case(v_incident);
  update public.csea_cases set content = p_content where id = v_case;
  return v_case;
end;
$$;

-- A moderator or the owner spots it without a "child" report (owner runs this in the SQL editor,
-- then runs the preservation retry).
create or replace function public.csea_open_case_for_meme(p_meme uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_incident bigint;
  v_case uuid;
begin
  select id into v_case from public.csea_cases where meme_id = p_meme and status <> 'closed_no_report' limit 1;
  if v_case is not null then return v_case; end if;
  if not exists (select 1 from public.memes where id = p_meme) then return null; end if;
  update public.memes set status = 'removed', removed_reason = 'moderator' where id = p_meme;
  insert into public.moderation_incidents (kind, user_id, sha256, phash, provider, categories)
  select 'moderator_suspected_csam', m.user_id, m.sha256, m.phash, 'moderator', jsonb_build_object('meme_id', m.id)
  from public.memes m where m.id = p_meme
  returning id into v_incident;
  return public.csea_open_case(v_incident);
end;
$$;

-- Re-upload of something already in a live case (exact or near-identical hash).
create or replace function public.csea_hash_match(p_sha256 text, p_phash text, p_max_distance integer default 6)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.csea_cases c
    where c.status <> 'closed_no_report'
      and (
        (p_sha256 is not null and c.content_sha256 = p_sha256)
        or (
          p_phash ~ '^[0-9a-f]{16}$' and c.content_phash ~ '^[0-9a-f]{16}$'
          and p_phash not in ('0000000000000000', 'ffffffffffffffff')
          and bit_count(('x' || c.content_phash)::bit(64) # ('x' || p_phash)::bit(64)) <= greatest(0, least(p_max_distance, 16))
        )
      )
  );
$$;

-- 6. Legal hold -----------------------------------------------------------------------------------
create or replace function public.csea_case_active(p_status text, p_retain_until date, p_purged_at timestamptz)
returns boolean language sql stable set search_path = ''
as $$
  select p_status = 'open'
      or (p_status = 'reported' and p_purged_at is null and p_retain_until >= public.csea_today());
$$;

-- True while an account's data must not be erased: a live case, or a "child" report on its content
-- that a moderator has not decided yet.
create or replace function public.csea_account_hold(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_user is not null and (
    exists (
      select 1 from public.csea_cases c
      where c.subject_user_id = p_user and public.csea_case_active(c.status, c.retain_until, c.purged_at)
    )
    or exists (
      select 1 from public.preservation_files f
      where f.case_id is null and f.subject_user_id = p_user and f.status = 'failed'
    )
    or exists (
      select 1 from public.reports r
      left join public.comments k on k.id = r.comment_id
      join public.memes m on m.id = coalesce(r.meme_id, k.meme_id)
      where r.status = 'open' and r.reason = 'child'
        and (k.user_id = p_user or m.user_id = p_user)
    )
    or exists (
      select 1 from public.content_reports r
      left join public.caption_battle_entries e on e.id = r.battle_entry_id
      left join public.profiles p on lower(p.username) = lower(r.reported_handle)
      where r.status = 'open' and r.reason = 'child'
        and (e.user_id = p_user or p.id = p_user)
    )
  );
$$;

-- The error text is neutral on purpose: an author deleting their own comment must not learn of a report.
-- Database backstop: also stops dashboard, script and cascade deletes (deleting auth.users
-- cascades to profiles, so it is refused too).
create or replace function public.tg_csea_hold()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb := to_jsonb(old);
  v_new jsonb;
  v_id uuid := (v_old ->> 'id')::uuid;
begin
  if tg_op = 'DELETE' then
    if tg_table_name = 'profiles' then
      if public.csea_account_hold(v_id) then raise exception 'temporarily_unavailable'; end if;
    elsif tg_table_name = 'memes' then
      if public.csea_account_hold((v_old ->> 'user_id')::uuid)
         or exists (
           select 1 from public.csea_cases c
           where c.meme_id = v_id and public.csea_case_active(c.status, c.retain_until, c.purged_at)
         )
         or exists (select 1 from public.reports r where r.meme_id = v_id and r.status = 'open' and r.reason = 'child') then
        raise exception 'temporarily_unavailable';
      end if;
    elsif tg_table_name = 'comments' then
      -- Once a case is open the comment text is inside it, so only undecided reports block here.
      if exists (select 1 from public.reports r where r.comment_id = v_id and r.status = 'open' and r.reason = 'child') then
        raise exception 'temporarily_unavailable';
      end if;
    end if;
    return old;
  end if;

  v_new := to_jsonb(new);
  -- Content in a case stays hidden until the owner closes the case as "not CSEA".
  if (v_new ->> 'status') in ('approved', 'visible', 'pending')
     and (v_old ->> 'status') = 'removed'
     and exists (
       select 1 from public.csea_cases c
       where c.status <> 'closed_no_report'
         and ((tg_table_name = 'memes' and c.meme_id = v_id)
           or (tg_table_name = 'comments' and c.comment_id = v_id)
           or (tg_table_name = 'caption_battle_entries' and c.battle_entry_id = v_id))
     ) then
    raise exception 'temporarily_unavailable';
  end if;
  -- A caption under an undecided "child" report cannot be rewritten by its author.
  if tg_table_name = 'caption_battle_entries'
     and ((v_old ->> 'top_text') is distinct from (v_new ->> 'top_text')
       or (v_old ->> 'bottom_text') is distinct from (v_new ->> 'bottom_text'))
     and exists (
       select 1 from public.content_reports r
       where r.battle_entry_id = v_id and r.status = 'open' and r.reason = 'child'
     ) then
    raise exception 'temporarily_unavailable';
  end if;
  return new;
end;
$$;
drop trigger if exists csea_hold_delete on public.profiles;
create trigger csea_hold_delete before delete on public.profiles for each row execute function public.tg_csea_hold();
drop trigger if exists csea_hold_delete on public.memes;
create trigger csea_hold_delete before delete on public.memes for each row execute function public.tg_csea_hold();
drop trigger if exists csea_hold_delete on public.comments;
create trigger csea_hold_delete before delete on public.comments for each row execute function public.tg_csea_hold();
drop trigger if exists csea_hold_status on public.memes;
create trigger csea_hold_status before update of status on public.memes for each row execute function public.tg_csea_hold();
drop trigger if exists csea_hold_status on public.comments;
create trigger csea_hold_status before update of status on public.comments for each row execute function public.tg_csea_hold();
drop trigger if exists csea_hold_status on public.caption_battle_entries;
create trigger csea_hold_status before update of status, top_text, bottom_text on public.caption_battle_entries
  for each row execute function public.tg_csea_hold();

-- 7. Owner tools (SQL editor only) ------------------------------------------------------------------
create or replace function public.csea_record_report(
  p_case uuid, p_sent_on date, p_report_info jsonb default null,
  p_nca_reference text default null, p_reference_issued_on date default null
)
returns date
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_until date;
begin
  if p_sent_on is null then raise exception 'csea_report_date_required'; end if;
  update public.csea_cases
  set status = 'reported',
      report_sent_on = p_sent_on,
      report_info = coalesce(p_report_info, report_info),
      nca_reference = coalesce(nullif(btrim(p_nca_reference), ''), nca_reference),
      nca_reference_issued_on = coalesce(p_reference_issued_on, nca_reference_issued_on)
  where id = p_case
  returning retain_until into v_until;
  if v_until is null then raise exception 'csea_case_not_found'; end if;
  update public.moderation_incidents set status = 'reported'
  where id = (select incident_id from public.csea_cases where id = p_case);
  return v_until;
end;
$$;

create or replace function public.csea_close_no_report(p_case uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if nullif(btrim(p_reason), '') is null then raise exception 'csea_reason_required'; end if;
  update public.csea_cases set status = 'closed_no_report', closed_reason = left(btrim(p_reason), 500) where id = p_case;
  update public.moderation_incidents set status = 'closed'
  where id = (select incident_id from public.csea_cases where id = p_case);
end;
$$;

-- 8. Expiry (DISABLED: csea_settings.expiry_enabled is false and nothing is scheduled) ------------------
-- Only reported cases past retain_until, with every file accounted for.
create or replace function public.csea_expired_cases()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select c.id from public.csea_cases c
  where (select s.expiry_enabled from public.csea_settings s where s.id = 1)
    and c.status = 'reported' and c.purged_at is null
    and c.report_sent_on is not null
    and c.retain_until < public.csea_today()
    and c.user_files_status = 'complete'
    and not exists (
      select 1 from public.preservation_files f
      where f.case_id = c.id and f.status in ('failed', 'delete_failed')
    );
$$;

-- Called after the stored files are confirmed gone. The case shell (id, dates, NCA reference) stays
-- for the 5-year reference period.
create or replace function public.csea_finish_purge(p_case uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.csea_expired_cases() e(id) where e.id = p_case) then return false; end if;
  if exists (select 1 from public.preservation_files f where f.case_id = p_case and f.status in ('stored', 'withheld')) then
    return false;
  end if;
  perform set_config('tm.csea_purge', 'on', true);
  delete from public.csea_snapshots where case_id = p_case;
  delete from public.preservation_files where case_id = p_case;
  update public.csea_cases
  set purged_at = now(), content = null, detection = null, report_info = null, subject_user_id = null,
      content_sha256 = null, content_phash = null
  where id = p_case;
  perform set_config('tm.csea_purge', 'off', true);
  return true;
end;
$$;

-- 5 years after issue the NCA reference itself goes. A reference with no issue date is never removed.
create or replace function public.csea_purge_references()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n integer;
begin
  if not (select s.expiry_enabled from public.csea_settings s where s.id = 1) then return 0; end if;
  perform set_config('tm.csea_purge', 'on', true);
  update public.csea_cases set nca_reference = null
  where purged_at is not null and nca_reference is not null and reference_retain_until < public.csea_today();
  get diagnostics v_n = row_count;
  perform set_config('tm.csea_purge', 'off', true);
  return v_n;
end;
$$;

-- 9. Grants -------------------------------------------------------------------------------------------
do $$
declare
  f text;
begin
  foreach f in array array[
    'csea_today()', 'tg_csea_case_retention()', 'tg_csea_no_delete()', 'tg_csea_incident_case()', 'tg_csea_hold()',
    'csea_snapshot_run(uuid, boolean)', 'csea_capture_snapshot(uuid)', 'csea_open_case(bigint)',
    'csea_open_publish_case(uuid, text, text, text, jsonb, jsonb)', 'csea_open_case_for_meme(uuid)',
    'csea_hash_match(text, text, integer)', 'csea_case_active(text, date, timestamptz)', 'csea_account_hold(uuid)',
    'csea_record_report(uuid, date, jsonb, text, date)', 'csea_close_no_report(uuid, text)',
    'csea_expired_cases()', 'csea_finish_purge(uuid)', 'csea_purge_references()'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated, service_role', f);
  end loop;
  -- Edge Functions need only these. The owner tools (record a report, close a case, open a case for
  -- a meme) stay SQL-editor only.
  foreach f in array array[
    'csea_today()', 'csea_capture_snapshot(uuid)',
    'csea_open_publish_case(uuid, text, text, text, jsonb, jsonb)',
    'csea_hash_match(text, text, integer)', 'csea_account_hold(uuid)',
    'csea_expired_cases()', 'csea_finish_purge(uuid)', 'csea_purge_references()'
  ] loop
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end
$$;

-- 10. mod_apply_decision_v2: unchanged except that the incident (and so the case and snapshot) is now
--     written BEFORE the profile text is cleared or the caption status changes --------------------------
create or replace function public.mod_apply_decision_v2(
  p_moderator uuid,
  p_meme_id uuid default null,
  p_comment_id uuid default null,
  p_battle_entry_id uuid default null,
  p_reported_handle text default null,
  p_decision text default 'approve',
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_handle text := nullif(regexp_replace(btrim(coalesce(p_reported_handle, '')), '^@+', ''), '');
  v_targets integer :=
    (case when p_meme_id is not null then 1 else 0 end)
    + (case when p_comment_id is not null then 1 else 0 end)
    + (case when p_battle_entry_id is not null then 1 else 0 end)
    + (case when v_handle is not null then 1 else 0 end);
  v_owner uuid;
  v_status text;
  v_note text := nullif(left(btrim(coalesce(p_note, '')), 300), '');
  v_top_reason text;
  v_suspended_until timestamptz;
begin
  if not exists (select 1 from public.profiles where id = p_moderator and role in ('moderator', 'admin')) then
    return jsonb_build_object('ok', false, 'error', 'not_moderator');
  end if;
  if v_targets <> 1 or p_decision not in ('approve', 'remove', 'remove_ban_hash', 'remove_suspend') then
    return jsonb_build_object('ok', false, 'error', 'bad_request');
  end if;

  if p_meme_id is not null or p_comment_id is not null then
    return public.mod_apply_decision(p_moderator, p_meme_id, p_comment_id, p_decision, p_note);
  end if;

  if p_decision = 'remove_ban_hash' then
    return jsonb_build_object('ok', false, 'error', 'bad_decision');
  end if;

  select reason into v_top_reason
  from public.content_reports
  where status = 'open'
    and (
      (p_battle_entry_id is not null and battle_entry_id = p_battle_entry_id)
      or (v_handle is not null and lower(reported_handle) = lower(v_handle))
    )
  order by public.report_reason_weight(reason) desc, created_at asc
  limit 1;

  if p_battle_entry_id is not null then
    select user_id, status into v_owner, v_status
    from public.caption_battle_entries
    where id = p_battle_entry_id
    for update;
    if v_status is null then
      return jsonb_build_object('ok', false, 'error', 'not_found');
    end if;
    -- T-042: open the child-safety case before anything below changes the reported content.
    if v_top_reason = 'child' and p_decision <> 'approve' then
      insert into public.moderation_incidents (kind, user_id, sha256, phash, provider, categories)
      values (
        'reported_child_battle_entry', v_owner, null, null, 'user_report',
        jsonb_build_object('battle_entry_id', p_battle_entry_id, 'reported_handle', v_handle)
      );
    end if;

    update public.caption_battle_entries
    set status = case when p_decision = 'approve' then 'approved' else 'removed' end,
        updated_at = now()
    where id = p_battle_entry_id;

    update public.content_reports
    set status = case when p_decision = 'approve' then 'dismissed' else 'resolved' end
    where status = 'open' and battle_entry_id = p_battle_entry_id;
  else
    select id into v_owner
    from public.profiles
    where lower(username) = lower(v_handle)
    limit 1;

    -- T-042: open the child-safety case before anything below changes the reported content.
    if v_top_reason = 'child' and p_decision <> 'approve' then
      insert into public.moderation_incidents (kind, user_id, sha256, phash, provider, categories)
      values (
        'reported_child_profile', v_owner, null, null, 'user_report',
        jsonb_build_object('battle_entry_id', p_battle_entry_id, 'reported_handle', v_handle)
      );
    end if;

    if p_decision <> 'approve' and v_owner is not null then
      -- T-030 G11: clear the bio AND the username; the person's posts stop showing the handle.
      -- The profile Edge Function refuses to let anyone claim a removed handle again.
      update public.profiles set bio = '', username = null where id = v_owner;
      update public.memes set author_name = 'AnonMemer' where user_id = v_owner;
      update public.comments set author_name = 'AnonMemer' where user_id = v_owner;
    end if;

    update public.content_reports
    set status = case when p_decision = 'approve' then 'dismissed' else 'resolved' end
    where status = 'open' and lower(reported_handle) = lower(v_handle);
  end if;

  if p_decision in ('remove', 'remove_suspend') and v_owner is not null then
    insert into public.profiles (id, strikes) values (v_owner, 1)
    on conflict (id) do update set strikes = public.profiles.strikes + 1;
  end if;

  if p_decision = 'remove_suspend' and v_owner is not null then
    v_suspended_until := now() + interval '7 days';
    update public.profiles
    set suspended_until = greatest(coalesce(suspended_until, now()), v_suspended_until)
    where id = v_owner;
  end if;

  insert into public.moderation_actions (
    moderator_id, action, battle_entry_id, reported_handle, target_user_id, reason, note
  )
  values (
    p_moderator, p_decision, p_battle_entry_id, v_handle, v_owner, v_top_reason, v_note
  );

  return jsonb_build_object(
    'ok', true,
    'decision', p_decision,
    'owner', v_owner,
    'child', coalesce(v_top_reason = 'child', false),
    'suspended_until', v_suspended_until
  );
end;
$$;
revoke all on function public.mod_apply_decision_v2(uuid, uuid, uuid, uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.mod_apply_decision_v2(uuid, uuid, uuid, uuid, text, text, text) to service_role;

-- 11. Cases for incidents already on file and not closed (their files were deleted by the old code;
--     this preserves the data that is left and starts the hold) ---------------------------------------
do $$
declare
  r record;
begin
  for r in select id from public.moderation_incidents where status <> 'closed' order by id loop
    perform public.csea_open_case(r.id);
  end loop;
end
$$;
