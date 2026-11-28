-- T-030 (D-010, 28 Nov 2026): free online-safety fixes. NOT applied yet: needs tech-lead review,
-- QA and Cormac's go before production. Apply BEFORE deploying the publish-meme, moderate and
-- profile Edge Functions from the same branch (publish-meme reads profiles.age_16_plus).
--
--   1. D2: profiles.age_16_plus + age_16_declared_at (yes/no answer + time only, never a date of
--      birth). Set by publish-meme on the first upload. The Vegas 18+ answer stays in the browser.
--   2. G3/G4: new report reasons (bullying, self_harm, terrorism, scam, me). 'child' and 'me'
--      hide the item after a single report. report_item / report_content redefined.
--   3. G3: appeals go through the takedown form: takedown_requests.kind accepts 'appeal'.
--   4. G11: removing a reported profile also clears the username (and the author name on the
--      person's memes and comments). The profile function refuses to hand a removed handle out again.
--   5. G1: instant moderator alert (same Vault webhook as the daily digest) for every
--      moderation_incidents row and every 'child', 'terrorism' or 'self_harm' report.

-- 1. Age declaration -------------------------------------------------------------------------
alter table public.profiles
  add column if not exists age_16_plus boolean,
  add column if not exists age_16_declared_at timestamptz;

comment on column public.profiles.age_16_plus is
  'T-030 D2: self-declared 16 or over (yes/no only). Never store a date of birth.';

-- Browsers cannot write profiles at all (migration 20261115000005 revoked insert/update/delete);
-- publish-meme sets the flag with the service role.

-- 2. Report reasons --------------------------------------------------------------------------
create or replace function public.report_reason_valid(p_reason text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(p_reason in (
    'sexual', 'violence', 'hate', 'bullying', 'self_harm', 'terrorism', 'scam',
    'child', 'me', 'spam', 'copyright', 'other'
  ), false);
$$;

-- Reasons that hide the item after ONE report (mirror: ONE_REPORT_HIDE_REASONS in moderationQueue.js).
create or replace function public.report_reason_hides_at_once(p_reason text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(p_reason in ('child', 'me'), false);
$$;

-- Queue severity (mirror: REPORT_REASONS weights in moderationQueue.js).
create or replace function public.report_reason_weight(p_reason text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_reason
    when 'child' then 100
    when 'terrorism' then 95
    when 'self_harm' then 90
    when 'me' then 85
    when 'sexual' then 80
    when 'violence' then 70
    when 'bullying' then 65
    when 'hate' then 60
    when 'scam' then 40
    when 'spam' then 30
    when 'copyright' then 25
    else 10
  end;
$$;

do $$
declare
  r record;
begin
  for r in
    select c.conrelid::regclass::text as tbl, c.conname
    from pg_constraint c
    where c.contype = 'c'
      and c.conrelid in ('public.reports'::regclass, 'public.content_reports'::regclass)
      and pg_get_constraintdef(c.oid) ilike '%reason%sexual%'
  loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
  end loop;
end $$;

alter table public.reports drop constraint if exists reports_reason_check;
alter table public.content_reports drop constraint if exists content_reports_reason_check;
alter table public.reports
  add constraint reports_reason_check check (public.report_reason_valid(reason));
alter table public.content_reports
  add constraint content_reports_reason_check check (public.report_reason_valid(reason));

create or replace function public.report_item(
  p_meme_id uuid default null,
  p_comment_id uuid default null,
  p_reason text default 'other',
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_reason text := lower(coalesce(p_reason, 'other'));
  v_note text := nullif(left(btrim(coalesce(p_note, '')), 300), '');
  v_inserted bigint;
  v_reporters integer;
  v_threshold integer := 3;
  v_hidden boolean := false;
  v_owner uuid;
  v_status text;
  v_rl jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'sign_in_required');
  end if;
  if (p_meme_id is null) = (p_comment_id is null) then
    return jsonb_build_object('ok', false, 'error', 'bad_request');
  end if;
  if not public.report_reason_valid(v_reason) then
    return jsonb_build_object('ok', false, 'error', 'bad_reason');
  end if;
  if exists (select 1 from public.profiles where id = v_uid and suspended_until > now()) then
    return jsonb_build_object('ok', false, 'error', 'suspended');
  end if;

  if p_meme_id is not null then
    select status, user_id into v_status, v_owner from public.memes where id = p_meme_id;
    if v_status is distinct from 'approved' then
      return jsonb_build_object('ok', false, 'error', 'not_found');
    end if;
  else
    select status, user_id into v_status, v_owner from public.comments where id = p_comment_id;
    if v_status is distinct from 'visible' then
      return jsonb_build_object('ok', false, 'error', 'not_found');
    end if;
  end if;

  if exists (
    select 1
    from public.reports r
    where r.reporter_id = v_uid
      and (
        (p_meme_id is not null and r.meme_id = p_meme_id)
        or (p_comment_id is not null and r.comment_id = p_comment_id)
      )
  ) then
    return jsonb_build_object('ok', true, 'already_reported', true, 'hidden', false);
  end if;

  v_rl := public.check_and_record_rate_limit(v_uid, 'report', public.request_ip_hash(), true);
  if not coalesce((v_rl->>'ok')::boolean, false) then
    return v_rl;
  end if;

  insert into public.reports (meme_id, comment_id, reporter_id, reason, note)
  values (p_meme_id, p_comment_id, v_uid, v_reason, v_note)
  on conflict do nothing
  returning id into v_inserted;

  if v_inserted is null then
    return jsonb_build_object('ok', true, 'already_reported', true, 'hidden', false);
  end if;

  select coalesce((select auto_hide_reports from public.moderation_settings where id = 1), 3)
  into v_threshold;

  select count(distinct reporter_id) into v_reporters
  from public.reports
  where status = 'open'
    and (meme_id = p_meme_id or comment_id = p_comment_id);

  if v_reporters >= greatest(1, v_threshold) or public.report_reason_hides_at_once(v_reason) then
    if p_meme_id is not null then
      update public.memes
      set status = 'pending',
          moderation = coalesce(moderation, '{}'::jsonb)
            || jsonb_build_object('auto_hidden', jsonb_build_object('at', now(), 'reporters', v_reporters, 'trigger', v_reason))
      where id = p_meme_id and status = 'approved';
    else
      update public.comments set status = 'pending' where id = p_comment_id and status = 'visible';
    end if;
    v_hidden := found;
    if v_hidden then
      insert into public.moderation_actions (moderator_id, action, meme_id, comment_id, target_user_id, reason, note)
      values (null, 'auto_hide', p_meme_id, p_comment_id, v_owner, v_reason, v_reporters || ' distinct reporter(s)');
      begin
        perform realtime.send(
          jsonb_build_object('meme_id', p_meme_id, 'comment_id', p_comment_id),
          'hidden', 'moderation', false
        );
      exception when others then
        null;
      end;
    end if;
  end if;

  return jsonb_build_object('ok', true, 'already_reported', false, 'hidden', v_hidden);
end;
$$;
revoke all on function public.report_item(uuid, uuid, text, text) from public, anon;
grant execute on function public.report_item(uuid, uuid, text, text) to authenticated, service_role;

create or replace function public.report_content(
  p_target_kind text,
  p_meme_id uuid default null,
  p_comment_id uuid default null,
  p_battle_entry_id uuid default null,
  p_reported_handle text default null,
  p_reason text default 'other',
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_kind text := lower(coalesce(p_target_kind, ''));
  v_reason text := lower(coalesce(p_reason, 'other'));
  v_note text := nullif(left(btrim(coalesce(p_note, '')), 300), '');
  v_handle text := regexp_replace(btrim(coalesce(p_reported_handle, '')), '^@+', '');
  v_threshold integer := 3;
  v_owner uuid;
  v_status text;
  v_rl jsonb;
  v_inserted uuid;
  v_reporters integer := 0;
  v_hidden boolean := false;
begin
  if v_kind in ('meme', 'comment') then
    return public.report_item(p_meme_id, p_comment_id, v_reason, p_note);
  end if;

  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'sign_in_required');
  end if;
  if v_kind not in ('battle_entry', 'profile') then
    return jsonb_build_object('ok', false, 'error', 'bad_request');
  end if;
  if not public.report_reason_valid(v_reason) then
    return jsonb_build_object('ok', false, 'error', 'bad_reason');
  end if;
  if exists (select 1 from public.profiles where id = v_uid and suspended_until > now()) then
    return jsonb_build_object('ok', false, 'error', 'suspended');
  end if;

  if v_kind = 'battle_entry' then
    if p_battle_entry_id is null then
      return jsonb_build_object('ok', false, 'error', 'bad_request');
    end if;
    select status, user_id into v_status, v_owner
    from public.caption_battle_entries
    where id = p_battle_entry_id;
    if v_status not in ('approved', 'pending') then
      return jsonb_build_object('ok', false, 'error', 'not_found');
    end if;
    if exists (
      select 1 from public.content_reports
      where reporter_id = v_uid and battle_entry_id = p_battle_entry_id
    ) then
      return jsonb_build_object('ok', true, 'already_reported', true, 'hidden', false);
    end if;
  else
    if v_handle !~ '^[A-Za-z0-9_.-]{2,32}$' then
      return jsonb_build_object('ok', false, 'error', 'bad_request');
    end if;
    if exists (
      select 1 from public.content_reports
      where reporter_id = v_uid and lower(reported_handle) = lower(v_handle)
    ) then
      return jsonb_build_object('ok', true, 'already_reported', true, 'hidden', false);
    end if;
    select id into v_owner from public.profiles where lower(username) = lower(v_handle) limit 1;
  end if;

  v_rl := public.check_and_record_rate_limit(v_uid, 'report', public.request_ip_hash(), true);
  if not coalesce((v_rl->>'ok')::boolean, false) then
    return v_rl;
  end if;

  insert into public.content_reports (
    target_kind, battle_entry_id, reported_handle, reporter_id, reason, note
  )
  values (
    v_kind,
    case when v_kind = 'battle_entry' then p_battle_entry_id else null end,
    case when v_kind = 'profile' then v_handle else null end,
    v_uid,
    v_reason,
    v_note
  )
  on conflict do nothing
  returning id into v_inserted;

  if v_inserted is null then
    return jsonb_build_object('ok', true, 'already_reported', true, 'hidden', false);
  end if;

  select coalesce((select auto_hide_reports from public.moderation_settings where id = 1), 3)
  into v_threshold;

  if v_kind = 'battle_entry' then
    select count(distinct reporter_id) into v_reporters
    from public.content_reports
    where status = 'open' and battle_entry_id = p_battle_entry_id;

    if v_reporters >= greatest(1, v_threshold) or public.report_reason_hides_at_once(v_reason) then
      update public.caption_battle_entries
      set status = 'pending',
          updated_at = now()
      where id = p_battle_entry_id and status = 'approved';
      v_hidden := found;
      if v_hidden then
        insert into public.moderation_actions (
          moderator_id, action, battle_entry_id, target_user_id, reason, note
        )
        values (
          null, 'auto_hide', p_battle_entry_id, v_owner, v_reason, v_reporters || ' distinct reporter(s)'
        );
      end if;
    end if;
  else
    select count(distinct reporter_id) into v_reporters
    from public.content_reports
    where status = 'open' and lower(reported_handle) = lower(v_handle);
  end if;

  return jsonb_build_object(
    'ok', true,
    'already_reported', false,
    'hidden', v_hidden,
    'distinct_reporters', v_reporters
  );
end;
$$;
revoke all on function public.report_content(text, uuid, uuid, uuid, text, text, text) from public, anon;
grant execute on function public.report_content(text, uuid, uuid, uuid, text, text, text) to authenticated, service_role;

-- 3. Appeals through the takedown form ------------------------------------------------------
do $$
declare
  r record;
begin
  for r in
    select c.conname
    from pg_constraint c
    where c.contype = 'c'
      and c.conrelid = 'public.takedown_requests'::regclass
      and pg_get_constraintdef(c.oid) ilike '%kind%photo_of_me%'
  loop
    execute format('alter table public.takedown_requests drop constraint %I', r.conname);
  end loop;
end $$;

alter table public.takedown_requests
  add constraint takedown_requests_kind_check
  check (kind in ('copyright', 'photo_of_me', 'privacy', 'appeal', 'other'));

create or replace function public.submit_takedown_request(
  p_target_url text,
  p_kind text default 'copyright',
  p_requester_email text default null,
  p_details text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_kind text := lower(btrim(coalesce(p_kind, 'copyright')));
  v_url text := left(btrim(coalesce(p_target_url, '')), 500);
  v_email text := nullif(left(btrim(coalesce(p_requester_email, '')), 200), '');
  v_details text := left(btrim(coalesce(p_details, '')), 1000);
  v_uuid_match text[];
  v_meme_id uuid := null;
  v_takedown_id uuid;
  v_rl jsonb;
  v_report_reason text;
  v_priority integer;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'sign_in_required');
  end if;

  if v_kind not in ('copyright', 'photo_of_me', 'privacy', 'appeal', 'other') then
    return jsonb_build_object('ok', false, 'error', 'invalid_kind');
  end if;

  if char_length(v_url) < 1 or char_length(v_details) < 5 then
    return jsonb_build_object('ok', false, 'error', 'missing_fields');
  end if;

  select public.check_and_record_rate_limit(v_uid, 'report', null, true) into v_rl;
  if coalesce((v_rl ->> 'ok')::boolean, false) is false then
    return v_rl;
  end if;

  v_uuid_match := regexp_match(
    v_url,
    '([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})'
  );
  if v_uuid_match is not null then
    select m.id into v_meme_id from public.memes m where m.id = v_uuid_match[1]::uuid;
  end if;

  -- Appeals are reviewed by a person but are not "takedowns": lower queue priority.
  v_priority := case when v_kind = 'appeal' then 70 else 95 end;

  insert into public.takedown_requests (
    reporter_id, meme_id, kind, target_url, requester_email, details, priority, status
  )
  values (
    v_uid, v_meme_id, v_kind, v_url, v_email, v_details, v_priority, 'open'
  )
  returning id into v_takedown_id;

  if v_meme_id is not null then
    if v_kind = 'appeal' then
      -- An appeal must never count as a report against the post: just log it for moderators.
      insert into public.moderation_actions (moderator_id, action, meme_id, target_user_id, reason, note)
      values (null, 'appeal', v_meme_id, v_uid, 'appeal', left(v_details, 300));
    else
      v_report_reason := case when v_kind = 'copyright' then 'copyright'
                              when v_kind = 'photo_of_me' then 'me'
                              else 'other' end;
      insert into public.reports (meme_id, reporter_id, reason, note)
      values (
        v_meme_id,
        v_uid,
        v_report_reason,
        left('[HIGH-PRIORITY TAKEDOWN: ' || v_kind || '] ' || v_details, 300)
      )
      on conflict do nothing;

      insert into public.moderation_actions (moderator_id, action, meme_id, reason, note)
      values (null, 'takedown_request', v_meme_id, v_kind, left(v_url || ' — ' || v_details, 300));
    end if;
  elsif v_kind = 'appeal' then
    insert into public.moderation_actions (moderator_id, action, target_user_id, reason, note)
    values (null, 'appeal', v_uid, 'appeal', left(v_url || ' — ' || v_details, 300));
  end if;

  return jsonb_build_object(
    'ok', true,
    'id', v_takedown_id,
    'meme_id', v_meme_id,
    'priority', v_priority
  );
end;
$$;
revoke all on function public.submit_takedown_request(text, text, text, text) from public, anon;
grant execute on function public.submit_takedown_request(text, text, text, text) to authenticated;

-- 4. Profile removal also resets the username (G11) -----------------------------------------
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

  if v_top_reason = 'child' and p_decision <> 'approve' then
    insert into public.moderation_incidents (kind, user_id, sha256, phash, provider, categories)
    values (
      'reported_child_' || case when p_battle_entry_id is not null then 'battle_entry' else 'profile' end,
      v_owner, null, null, 'user_report',
      jsonb_build_object('battle_entry_id', p_battle_entry_id, 'reported_handle', v_handle)
    );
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

-- 5. Instant moderator alerts (G1) ----------------------------------------------------------
-- Same Discord webhook as the daily digest (Vault secret `moderation_digest_webhook_url`).
-- pg_net queues the request, so the insert never waits for Discord. Messages carry no user
-- data and no image: only what happened, an id and the queue link.
create or replace function public.moderation_instant_alert(p_text text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
begin
  begin
    select decrypted_secret into v_url from vault.decrypted_secrets where name = 'moderation_digest_webhook_url' limit 1;
  exception when others then
    v_url := null;
  end;
  if v_url is null or v_url not like 'https://%' then
    return false;
  end if;
  begin
    perform net.http_post(
      url := v_url,
      body := jsonb_build_object('content', left(coalesce(p_text, ''), 1900)),
      headers := '{"Content-Type": "application/json"}'::jsonb
    );
  exception when others then
    return false;
  end;
  return true;
end;
$$;
revoke all on function public.moderation_instant_alert(text) from public, anon, authenticated;
grant execute on function public.moderation_instant_alert(text) to service_role;

create or replace function public.tg_alert_moderation_incident()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform public.moderation_instant_alert(
      format(
        E'🚨 **Child-safety incident #%s** (%s)\nFollow the CSAM procedure now. Do not download or share the content.\nQueue: https://thememes.net/admin/moderation',
        new.id, coalesce(new.kind, 'unknown')
      )
    );
  exception when others then
    null; -- an alert must never block the incident row
  end;
  return new;
end;
$$;

create or replace function public.tg_alert_urgent_report()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target text;
  v_row jsonb;
begin
  if new.reason not in ('child', 'terrorism', 'self_harm') then
    return new;
  end if;
  -- to_jsonb(new): the same trigger runs on reports and content_reports (different columns).
  v_row := to_jsonb(new);
  v_target := case
    when v_row ->> 'meme_id' is not null then 'meme ' || (v_row ->> 'meme_id')
    when v_row ->> 'comment_id' is not null then 'comment ' || (v_row ->> 'comment_id')
    when v_row ->> 'battle_entry_id' is not null then 'battle caption ' || (v_row ->> 'battle_entry_id')
    when v_row ->> 'target_kind' = 'profile' then 'a profile'
    else 'an item'
  end;
  begin
    perform public.moderation_instant_alert(
      format(
        E'🚨 **Urgent report: %s** on %s\n%s\nQueue: https://thememes.net/admin/moderation',
        case new.reason when 'child' then 'involves a child' when 'terrorism' then 'terrorism' else 'self-harm or suicide' end,
        v_target,
        case when new.reason = 'child'
          then 'It is hidden already. Follow the CSAM procedure; do not download or share it.'
          else 'Please check it now.' end
      )
    );
  exception when others then
    null;
  end;
  return new;
end;
$$;

revoke all on function public.tg_alert_moderation_incident() from public, anon, authenticated;
revoke all on function public.tg_alert_urgent_report() from public, anon, authenticated;

drop trigger if exists moderation_incidents_instant_alert on public.moderation_incidents;
create trigger moderation_incidents_instant_alert
  after insert on public.moderation_incidents
  for each row execute function public.tg_alert_moderation_incident();

drop trigger if exists reports_instant_alert on public.reports;
create trigger reports_instant_alert
  after insert on public.reports
  for each row execute function public.tg_alert_urgent_report();

drop trigger if exists content_reports_instant_alert on public.content_reports;
create trigger content_reports_instant_alert
  after insert on public.content_reports
  for each row execute function public.tg_alert_urgent_report();
