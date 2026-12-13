-- Şakirpaşa Atölye Kampüsü — Supabase schema (run once in Supabase SQL Editor).
-- Data kept: nickname, department, class, scores. Nothing else (KVKK, minors).
-- Clients use the public anon key; tables are closed by RLS, writes only go through
-- SECURITY DEFINER functions that validate input.

create extension if not exists pgcrypto;

create table if not exists players (
  id          uuid primary key,
  secret_hash text not null,
  nick        text not null,
  nick_norm   text not null unique,
  dept        text not null check (dept in ('metal','tesisat','motor','plastik')),
  sinif       text not null check (sinif in ('9','10','11','12')),
  sube        text not null default '' check (sube ~ '^[A-H]?$'),
  banned      boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists scores (
  id          bigint generated always as identity primary key,
  player_id   uuid not null references players(id) on delete cascade,
  game        text not null,
  score       integer not null check (score >= 0),
  duration_ms integer not null,
  stats       jsonb not null default '{}',
  week        date not null,
  created_at  timestamptz not null default now()
);
create index if not exists scores_game_week on scores (game, week, score desc);

-- Per-game limits used to reject impossible scores.
create table if not exists games (
  id          text primary key,
  max_score   integer not null,
  min_duration_ms integer not null
);
insert into games values ('kaynak', 150000, 175000) on conflict (id) do update set max_score = excluded.max_score, min_duration_ms = excluded.min_duration_ms;
insert into games values ('servis', 100000, 235000) on conflict (id) do update set max_score = excluded.max_score, min_duration_ms = excluded.min_duration_ms;

alter table players enable row level security;
alter table scores  enable row level security;
alter table games   enable row level security;
-- no policies → anon can't read/write tables directly; only the views/functions below.

-- Monday 00:00 Turkey time
create or replace function tr_week(ts timestamptz default now()) returns date
language sql immutable as $$ select date_trunc('week', ts at time zone 'Europe/Istanbul')::date $$;

-- Same normalization as js/core/filter.js (lowercase, Turkish → ASCII, leetspeak, letters only, no repeats)
create or replace function norm_nick(n text) returns text language sql immutable as $$
  select regexp_replace(regexp_replace(
           translate(lower(translate(n, 'İI', 'ii')), 'ışçğöüâîû01345789@$!', 'iscgouaiuoieastbgasi'),
         '[^a-z]', '', 'g'), '(.)\1+', '\1', 'g')
$$;

create table if not exists banned_words (w text primary key, exact boolean not null default false);
insert into banned_words (w, exact) values
 ('orospu',false),('orosbu',false),('siktir',false),('sikerim',false),('sikeyim',false),('sikim',false),('sikik',false),
 ('sikis',false),('yarak',false),('yarrak',false),('amcik',false),('amina',false),('gotveren',false),('ibne',false),
 ('pezevenk',false),('kahpe',false),('kaltak',false),('surtuk',false),('yavsak',false),('gavat',false),('pust',false),
 ('anani',false),('ananin',false),('porno',false),('fuck',false),('nazi',false),('hitler',false),
 ('amk',true),('aq',true),('amq',true),('mk',true),('oc',true),('got',true),('pic',true),('sik',true),('am',true)
on conflict do nothing;

create or replace function register_player(p_id uuid, p_secret text, p_nick text, p_dept text, p_sinif text, p_sube text)
returns void language plpgsql security definer set search_path = public as $$
declare n text := norm_nick(p_nick); existing players;
begin
  if length(trim(p_nick)) < 3 or length(trim(p_nick)) > 16 or p_nick !~ '^[A-Za-zÇĞİÖŞÜçğıöşü0-9_ .-]+$' or p_nick ~ '\d{4,}' then
    raise exception 'nick_bad';
  end if;
  if exists (select 1 from banned_words b where (b.exact and n = b.w) or (not b.exact and position(b.w in n) > 0)) then
    raise exception 'nick_bad';
  end if;
  select * into existing from players where id = p_id;
  if found then
    if existing.secret_hash <> crypt(p_secret, existing.secret_hash) then raise exception 'not_owner'; end if;
    if exists (select 1 from players where nick_norm = n and id <> p_id) then raise exception 'nick_taken'; end if;
    update players set nick = trim(p_nick), nick_norm = n, dept = p_dept, sinif = p_sinif, sube = coalesce(p_sube,'') where id = p_id;
  else
    if exists (select 1 from players where nick_norm = n) then raise exception 'nick_taken'; end if;
    insert into players (id, secret_hash, nick, nick_norm, dept, sinif, sube)
    values (p_id, crypt(p_secret, gen_salt('bf')), trim(p_nick), n, p_dept, p_sinif, coalesce(p_sube,''));
  end if;
end $$;

create or replace function submit_score(p_player uuid, p_secret text, p_game text, p_score int, p_duration_ms int, p_stats jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare pl players; g games; recent int; rank int;
begin
  select * into pl from players where id = p_player;
  if not found or pl.banned or pl.secret_hash <> crypt(p_secret, pl.secret_hash) then raise exception 'not_owner'; end if;
  select * into g from games where id = p_game;
  if not found then raise exception 'bad_game'; end if;
  if p_score < 0 or p_score > g.max_score or p_duration_ms < g.min_duration_ms then raise exception 'rejected'; end if;
  -- at most one submission per 60 s per player (a round lasts 180 s)
  select count(*) into recent from scores where player_id = p_player and created_at > now() - interval '60 seconds';
  if recent > 0 then raise exception 'too_fast'; end if;
  insert into scores (player_id, game, score, duration_ms, stats, week) values (p_player, p_game, p_score, p_duration_ms, coalesce(p_stats,'{}'), tr_week());
  select count(*) + 1 into rank from (
    select player_id, max(score) best from scores where game = p_game and week = tr_week() group by player_id
  ) t where t.best > (select max(score) from scores where player_id = p_player and game = p_game and week = tr_week());
  return json_build_object('week_rank', rank);
end $$;

create or replace view weekly_best with (security_invoker = false) as
  select distinct on (s.game, s.player_id) s.game, s.player_id, p.nick, p.dept, p.sinif, p.sube, s.score, s.created_at
  from scores s join players p on p.id = s.player_id
  where s.week = tr_week() and not p.banned
  order by s.game, s.player_id, s.score desc;

create or replace view alltime_best with (security_invoker = false) as
  select distinct on (s.game, s.player_id) s.game, s.player_id, p.nick, p.dept, p.sinif, p.sube, s.score, s.created_at
  from scores s join players p on p.id = s.player_id
  where not p.banned
  order by s.game, s.player_id, s.score desc;

create or replace view dept_war with (security_invoker = false) as
  select p.dept, sum(b.best) as total, count(distinct b.player_id) as players
  from (select player_id, game, max(score) best from scores where week = tr_week() group by player_id, game) b
  join players p on p.id = b.player_id
  where not p.banned
  group by p.dept;

grant select on weekly_best, alltime_best, dept_war to anon;
grant execute on function register_player(uuid,text,text,text,text,text), submit_score(uuid,text,text,int,int,jsonb) to anon;
