-- ============================================================================
-- Migration 20261227063000 — Snowball Knockdown 3D & Neon Stack Drop
-- 1. Register 'snowball' and 'stackdrop' on public.scores and
--    public.arcade_game_limits() so cabinet leaderboards accept scores.
-- 2. Register all 30 ARCADE_GAMES_CATALOG ids on public.game_ratings and
--    public.rate_game() so every lobby game can be rated 1–5 stars.
-- Keep limits in step with ARCADE_SCORE_LIMITS in src/utils/arcadeLeaderboards.js.
-- ============================================================================

ALTER TABLE public.scores
  DROP CONSTRAINT IF EXISTS scores_game_check;

ALTER TABLE public.scores
  ADD CONSTRAINT scores_game_check CHECK (
    game = ANY (ARRAY[
      'pinball'::text,
      'crush'::text,
      'stocks'::text,
      'pusher'::text,
      'blackjack'::text,
      'roulette'::text,
      'slots'::text,
      'poker'::text,
      'bingo'::text,
      'derby'::text,
      'hilow'::text,
      'invaders'::text,
      'serpent'::text,
      'blaster'::text,
      'sunset'::text,
      'void'::text,
      'riders'::text,
      'crossing'::text,
      'defense'::text,
      'ghostlap'::text,
      'snowball'::text,
      'stackdrop'::text
    ])
  );

CREATE OR REPLACE FUNCTION public.arcade_game_limits(p_game text)
RETURNS TABLE(base_score integer, per_sec integer, hard_max integer)
LANGUAGE sql
IMMUTABLE
SET search_path TO ''
AS $function$
  select l.base_score, l.per_sec, l.hard_max
  from (
    values
      ('pinball',   15000, 3000, 1000000),
      ('crush',      8000, 1800,  500000),
      ('pusher',     6000, 1500,  500000),
      ('stocks',     2000,  400,  250000),
      ('slots',      6000, 1200,  250000),
      ('blackjack',  5000, 1000,  250000),
      ('roulette',   8000, 1500,  250000),
      ('poker',      6000, 1200,  250000),
      ('bingo',      3000,  600,  100000),
      ('derby',      4000,  900,  150000),
      ('hilow',       100,   12,    5000),
      ('invaders',   6000, 1500,  500000),
      ('serpent',    4000,  900,  250000),
      ('blaster',    5000, 1200,  400000),
      ('sunset',     8000, 1800,  600000),
      ('void',       6000, 1500,  500000),
      ('riders',     5000, 1200,  300000),
      ('crossing',    400,   40,   50000),
      ('defense',    5000,  800,  500000),
      ('ghostlap',    800,   20,   60000),
      ('snowball',  10000, 1200,  250000),
      ('stackdrop',  6000, 1500,  250000)
  ) as l(game, base_score, per_sec, hard_max)
  where l.game = p_game;
$function$;

REVOKE ALL ON FUNCTION public.arcade_game_limits(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.arcade_game_limits(text) TO service_role;

ALTER TABLE public.game_ratings
  DROP CONSTRAINT IF EXISTS game_ratings_game_id_check;

ALTER TABLE public.game_ratings
  ADD CONSTRAINT game_ratings_game_id_check CHECK (
    game_id = ANY (ARRAY[
      'bingo'::text,
      'pusher'::text,
      'roulette'::text,
      'blackjack'::text,
      'poker'::text,
      'slots'::text,
      'eightball'::text,
      'derby'::text,
      'invaders'::text,
      'serpent'::text,
      'blaster'::text,
      'sunset'::text,
      'void'::text,
      'riders'::text,
      'pinball'::text,
      'crush'::text,
      'guess'::text,
      'hilow'::text,
      'swipe'::text,
      'battle'::text,
      'stocks'::text,
      'snowball'::text,
      'stackdrop'::text,
      'thousand'::text,
      'forehead'::text,
      'dyno'::text,
      'ghostlap'::text,
      'defense'::text,
      'crossing'::text,
      'wreckers'::text
    ])
  );

CREATE OR REPLACE FUNCTION public.rate_game(p_game_id text, p_stars integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_avg numeric;
  v_count bigint;
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  if p_stars is null or p_stars < 1 or p_stars > 5 then
    raise exception 'stars must be between 1 and 5' using errcode = '22023';
  end if;

  if p_game_id is null or p_game_id not in (
    'bingo', 'pusher', 'roulette', 'blackjack', 'poker', 'slots', 'eightball', 'derby',
    'invaders', 'serpent', 'blaster', 'sunset', 'void', 'riders', 'pinball', 'crush',
    'guess', 'hilow', 'swipe', 'battle', 'stocks',
    'snowball', 'stackdrop', 'thousand', 'forehead', 'dyno', 'ghostlap', 'defense', 'crossing', 'wreckers'
  ) then
    raise exception 'unknown game id' using errcode = '22023';
  end if;

  insert into public.game_ratings (game_id, user_id, stars, updated_at)
  values (p_game_id, v_uid, p_stars::smallint, now())
  on conflict (game_id, user_id) do update
    set stars = excluded.stars,
        updated_at = now();

  select round(avg(stars)::numeric, 2), count(*)
  into v_avg, v_count
  from public.game_ratings
  where game_id = p_game_id;

  return jsonb_build_object(
    'ok', true,
    'game_id', p_game_id,
    'stars', p_stars,
    'avg_stars', coalesce(v_avg, p_stars::numeric),
    'rating_count', coalesce(v_count, 1)
  );
end;
$function$;

REVOKE ALL ON FUNCTION public.rate_game(text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rate_game(text, integer) TO authenticated, service_role;
