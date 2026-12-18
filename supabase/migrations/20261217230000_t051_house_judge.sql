-- T-051 House Judge (Cormac approved 17 Dec 2026, D-022).
-- One labelled "House Judge's pick" per battle, drawn at random from people's captions
-- 3 hours before close. It is NEVER a vote: scores stay people-only. It is used only to
-- break a tie on votes (including 0-0), ahead of "earliest entry".
-- Also exposes the battle's total Funny votes so the card can show honest activity.

alter table public.battles
  add column if not exists house_pick_entry_id uuid
    references public.caption_battle_entries(id) on delete set null,
  add column if not exists house_picked_at timestamptz;

-- Draw the House Judge's pick for one battle (idempotent: keeps an existing approved pick).
-- Truly random (random()) and stored once, so nobody can work it out in advance (legal, 18 Dec).
create or replace function public.house_judge_pick(p_battle_id uuid)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_pick uuid;
begin
  select house_pick_entry_id into v_pick from public.battles where id = p_battle_id;
  if v_pick is not null then
    -- keep an existing pick only while it is still an approved caption
    if exists (select 1 from public.caption_battle_entries where id = v_pick and status = 'approved') then
      return v_pick;
    end if;
  end if;

  select e.id into v_pick
  from public.caption_battle_entries e
  where e.battle_id = p_battle_id and e.status = 'approved' and not e.is_house
    and not public.is_house_user(e.user_id)
  order by random()
  limit 1;

  -- only write if nobody else drew a valid pick meanwhile (two ticks at once)
  update public.battles b
  set house_pick_entry_id = v_pick,
      house_picked_at = case when v_pick is null then null else now() end
  where b.id = p_battle_id
    and (b.house_pick_entry_id is null
         or not exists (select 1 from public.caption_battle_entries x
                        where x.id = b.house_pick_entry_id and x.status = 'approved'));
  select house_pick_entry_id into v_pick from public.battles where id = p_battle_id;
  return v_pick;
end;
$function$;

revoke all on function public.house_judge_pick(uuid) from public, anon, authenticated;
grant execute on function public.house_judge_pick(uuid) to service_role;

-- battle_tick: same as before, plus the House Judge draw from 3 hours before close.
create or replace function public.battle_tick()
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_id uuid;
begin
  perform public.ensure_daily_battle(public.battle_today());
  update public.battles set status = 'live'
  where status = 'scheduled' and starts_at <= now() and ends_at > now();

  for v_id in
    select id from public.battles
    where status = 'live' and house_pick_entry_id is null
      and ends_at > now() and ends_at - interval '3 hours' <= now()
  loop
    perform public.house_judge_pick(v_id);
  end loop;

  for v_id in
    select id from public.battles where status in ('live', 'judging', 'scheduled') and ends_at <= now()
  loop
    update public.battles set status = 'live' where id = v_id and status = 'scheduled';
    perform public.close_battle(v_id);
  end loop;
end;
$function$;

-- close_battle: same as before, except ties on votes go to the House Judge's pick
-- before earliest entry. House captions still never rank or win.
create or replace function public.close_battle(p_battle_id uuid)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_b public.battles%rowtype;
  v_prizes jsonb;
  v_top record;
  v_pick uuid;
begin
  select * into v_b from public.battles where id = p_battle_id for update;
  if not found or v_b.status not in ('live', 'judging') then
    return;
  end if;
  update public.battles set status = 'judging' where id = p_battle_id;

  -- late entries / no tick in the window: make sure a pick exists before ranking
  v_pick := public.house_judge_pick(p_battle_id);

  update public.caption_battle_entries set rank = null
  where battle_id = p_battle_id and is_house;

  update public.caption_battle_entries e
  set rank = r.rnk
  from (
    select id, row_number() over (
      order by score desc, (id = v_pick) desc nulls last, created_at asc
    ) as rnk
    from public.caption_battle_entries
    where battle_id = p_battle_id and status = 'approved' and not is_house
      and not public.is_house_user(user_id)
  ) r
  where e.id = r.id;

  select s.prizes into v_prizes from public.battle_settings s where s.id;

  insert into public.battle_awards (battle_id, user_id, entry_id, rank, badge, mdollarz)
  select p_battle_id, e.user_id, e.id, e.rank,
         coalesce(pz.p ->> 'badge', 'podium_finish'), coalesce((pz.p ->> 'mdollarz')::integer, 0)
  from public.caption_battle_entries e
  join lateral (
    select x as p from jsonb_array_elements(v_prizes) x where (x ->> 'rank')::integer = e.rank limit 1
  ) pz on true
  where e.battle_id = p_battle_id and e.status = 'approved' and not e.is_house and e.rank between 1 and 3
  on conflict (battle_id, user_id) do nothing;

  select e.* into v_top
  from public.caption_battle_entries e
  where e.battle_id = p_battle_id and e.status = 'approved' and not e.is_house and e.rank = 1;

  if found then
    insert into public.caption_battle_winners (
      battle_date, battle_id, entry_id, user_id, author_name, template_id, image_url,
      top_text, bottom_text, winning_score, crowned_until
    ) values (
      v_b.battle_day, p_battle_id, v_top.id, v_top.user_id, v_top.author_name,
      coalesce(v_b.template_id, 'custom'), v_b.image_url,
      v_top.top_text, v_top.bottom_text, greatest(0, v_top.score), v_b.ends_at + interval '24 hours'
    )
    on conflict (battle_date) do nothing;
  end if;

  update public.battles set status = 'complete', closed_at = now() where id = p_battle_id;
end;
$function$;

-- get_battle_state: same as before, plus battle.house_pick, vote_count, house_entry_count
-- and previous.house_pick_entry_id.
create or replace function public.get_battle_state(p_battle_id uuid default null::uuid)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_b public.battles%rowtype;
  v_prev public.battles%rowtype;
  v_threshold integer;
  v_my_votes jsonb := '[]'::jsonb;
  v_my_skips jsonb := '[]'::jsonb;
  v_vote_count integer := 0;
  v_others integer := 0;
  v_show_totals boolean;
  v_entries jsonb;
  v_my_entry jsonb;
  v_prev_top jsonb;
  v_my_award jsonb;
  v_entry_count integer;
  v_human_count integer := 0;
  v_total_votes integer := 0;
  v_house_pick jsonb;
begin
  perform public.battle_tick();

  if p_battle_id is not null then
    select * into v_b from public.battles where id = p_battle_id and status in ('live', 'judging', 'complete');
  else
    select * into v_b from public.battles where status = 'live' order by starts_at desc limit 1;
  end if;

  select s.votes_before_totals into v_threshold from public.battle_settings s where s.id;

  if v_b.id is not null then
    select count(*) into v_entry_count
    from public.caption_battle_entries where battle_id = v_b.id and status = 'approved';
    select count(*) into v_human_count
    from public.caption_battle_entries where battle_id = v_b.id and status = 'approved' and not is_house;

    select count(*) into v_total_votes
    from public.caption_battle_votes v
    join public.caption_battle_entries e on e.id = v.entry_id
    where e.battle_id = v_b.id and e.status = 'approved' and v.direction = 1;

    if v_b.house_pick_entry_id is not null then
      select jsonb_build_object('id', e.id, 'author_name', e.author_name,
                                'top_text', e.top_text, 'bottom_text', e.bottom_text)
      into v_house_pick
      from public.caption_battle_entries e
      where e.id = v_b.house_pick_entry_id and e.status = 'approved';
    end if;

    if v_uid is not null then
      select coalesce(jsonb_agg(v.entry_id) filter (where v.direction = 1), '[]'::jsonb), count(*)
      into v_my_votes, v_vote_count
      from public.caption_battle_votes v
      join public.caption_battle_entries e on e.id = v.entry_id
      where v.user_id = v_uid and e.battle_id = v_b.id;

      select coalesce(jsonb_agg(v.entry_id) filter (where v.direction = 0), '[]'::jsonb)
      into v_my_skips
      from public.caption_battle_votes v
      join public.caption_battle_entries e on e.id = v.entry_id
      where v.user_id = v_uid and e.battle_id = v_b.id;

      select to_jsonb(x) into v_my_entry from (
        select e.id, e.top_text, e.bottom_text, e.status, e.created_at, e.updated_at, e.rank,
               case when v_b.status = 'complete' then e.score end as score
        from public.caption_battle_entries e
        where e.battle_id = v_b.id and e.user_id = v_uid
      ) x;
    end if;

    select count(*) into v_others
    from public.caption_battle_entries
    where battle_id = v_b.id and status = 'approved' and (v_uid is null or user_id <> v_uid);

    v_show_totals := v_b.status = 'complete' or v_vote_count >= least(v_threshold, v_others);

    select coalesce(jsonb_agg(to_jsonb(q) order by q.sort_score desc, q.created_at), '[]'::jsonb)
    into v_entries
    from (
      select e.id, e.author_name, e.top_text, e.bottom_text, e.status, e.created_at, e.rank,
             e.is_house,
             (v_uid is not null and e.user_id = v_uid) as is_mine,
             case when v_show_totals then e.score end as score,
             case when v_show_totals then e.score else 0 end as sort_score
      from public.caption_battle_entries e
      where e.battle_id = v_b.id
        and (e.status = 'approved' or (v_uid is not null and e.user_id = v_uid and e.status = 'pending'))
      order by e.score desc, e.created_at
      limit 200
    ) q;
  end if;

  select * into v_prev from public.battles
  where status = 'complete' and (v_b.id is null or id <> v_b.id)
  order by ends_at desc limit 1;

  if v_prev.id is not null then
    select coalesce(jsonb_agg(to_jsonb(t) order by t.rank), '[]'::jsonb) into v_prev_top
    from (
      select e.id, e.rank, e.author_name, e.top_text, e.bottom_text, e.score
      from public.caption_battle_entries e
      where e.battle_id = v_prev.id and e.status = 'approved' and e.rank between 1 and 3
    ) t;
    if v_uid is not null then
      select to_jsonb(a) into v_my_award from (
        select battle_id, rank, badge, mdollarz, claimed_at from public.battle_awards
        where battle_id = v_prev.id and user_id = v_uid
      ) a;
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'battle', case when v_b.id is null then null else jsonb_build_object(
      'id', v_b.id, 'battle_day', v_b.battle_day, 'image_url', v_b.image_url,
      'template_id', v_b.template_id, 'title', v_b.title, 'prompt', v_b.prompt, 'theme', v_b.theme,
      'starts_at', v_b.starts_at, 'ends_at', v_b.ends_at, 'status', v_b.status, 'sponsor', v_b.sponsor,
      'house_pick', v_house_pick
    ) end,
    'entry_count', coalesce(v_entry_count, 0),
    'human_entry_count', coalesce(v_human_count, 0),
    'house_entry_count', greatest(0, coalesce(v_entry_count, 0) - coalesce(v_human_count, 0)),
    'vote_count', coalesce(v_total_votes, 0),
    'entries', coalesce(v_entries, '[]'::jsonb),
    'show_totals', coalesce(v_show_totals, false),
    'votes_needed', greatest(0, least(coalesce(v_threshold, 3), v_others) - v_vote_count),
    'my_votes', v_my_votes,
    'my_skips', v_my_skips,
    'my_entry', v_my_entry,
    'previous', case when v_prev.id is null then null else jsonb_build_object(
      'id', v_prev.id, 'battle_day', v_prev.battle_day, 'image_url', v_prev.image_url,
      'title', v_prev.title, 'theme', v_prev.theme, 'ends_at', v_prev.ends_at,
      'top', coalesce(v_prev_top, '[]'::jsonb), 'my_award', v_my_award,
      'house_pick_entry_id', v_prev.house_pick_entry_id
    ) end,
    'settings', (select jsonb_build_object('caption_max', s.caption_max, 'votes_before_totals', s.votes_before_totals)
                 from public.battle_settings s where s.id)
  );
end;
$function$;
