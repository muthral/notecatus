-- =====================================================================
-- notecatus — skema database Supabase (jalankan SEKALI di SQL Editor)
-- Aman dijalankan ulang (idempotent). Urutan: tabel → fungsi → trigger → RLS.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. TABEL
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  username         text unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name     text check (char_length(display_name) <= 60),
  avatar_url       text,
  bio              text check (char_length(bio) <= 280),
  is_premium       boolean not null default false,
  quest_collections uuid[] not null default '{}',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists public.notebooks (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references public.profiles(id) on delete cascade,
  title              text not null default 'Untitled' check (char_length(title) <= 100),
  mode               text not null default 'translate' check (mode in ('focus','translate','custom')),
  content            jsonb not null default '{"type":"doc","content":[]}',
  "sourceLang"       text not null default 'en-US',
  "targetLang"       text not null default 'id-ID',
  "globalLang"       text not null default 'en-US',
  is_published       boolean not null default false,
  is_public          boolean not null default false,
  public_source      text not null default 'individual' check (public_source in ('individual','collection')),
  share_id           uuid unique,
  origin_user_id     uuid references public.profiles(id) on delete set null,
  origin_notebook_id uuid,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index if not exists notebooks_user_updated_idx on public.notebooks (user_id, updated_at desc);
create index if not exists notebooks_public_idx on public.notebooks (user_id) where is_public;

create table if not exists public.collections (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 60),
  share_id     uuid unique,
  is_published boolean not null default false,
  created_at   timestamptz not null default now()
);
create index if not exists collections_user_idx on public.collections (user_id, created_at desc);

create table if not exists public.collection_notebooks (
  id            uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.collections(id) on delete cascade,
  notebook_id   uuid not null references public.notebooks(id) on delete cascade,
  created_at    timestamptz not null default now(),
  unique (collection_id, notebook_id)
);
create index if not exists collection_notebooks_nb_idx on public.collection_notebooks (notebook_id);

create table if not exists public.user_stats (
  user_id           uuid primary key references public.profiles(id) on delete cascade,
  total_points      integer not null default 0,
  total_notebooks   integer not null default 0,
  current_league    integer not null default 3 check (current_league between 1 and 4),
  streak_days       integer not null default 0,
  total_diamonds    integer not null default 0,
  total_quizzes     integer not null default 0,
  daily_quiz_counts jsonb not null default '{}',
  last_quest_date   date,
  updated_at        timestamptz not null default now()
);

create table if not exists public.quest_history (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  notebook_id uuid not null references public.notebooks(id) on delete cascade,
  played_at   timestamptz not null default now()
);
create index if not exists quest_history_user_idx on public.quest_history (user_id, played_at desc);

create table if not exists public.weekly_leaderboard (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  week_start date not null,
  league_id  integer not null default 3 check (league_id between 1 and 4),
  group_id   integer not null default 1,
  points     integer not null default 0,
  unique (user_id, week_start)
);
create index if not exists weekly_lb_group_idx on public.weekly_leaderboard (week_start, league_id, group_id, points desc);

create table if not exists public.followers (
  id           uuid primary key default gen_random_uuid(),
  follower_id  uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at   timestamptz not null default now(),
  unique (follower_id, following_id),
  check (follower_id <> following_id)
);
create index if not exists followers_following_idx on public.followers (following_id, created_at desc);
create index if not exists followers_follower_idx on public.followers (follower_id, created_at desc);

create table if not exists public.reports (
  id             uuid primary key default gen_random_uuid(),
  reporter_id    uuid not null references public.profiles(id) on delete cascade,
  target_user_id uuid not null references public.profiles(id) on delete cascade,
  reason         text not null check (reason in ('spam','inappropriate','harassment','other')),
  reason_detail  text check (char_length(reason_detail) <= 1000),
  status         text not null default 'pending',
  created_at     timestamptz not null default now()
);

create table if not exists public.deletion_requests (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null,
  email        text,
  reason       text,
  status       text not null default 'pending',
  requested_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. FUNGSI UTILITAS & TRIGGER
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
drop trigger if exists trg_notebooks_updated on public.notebooks;
create trigger trg_notebooks_updated before update on public.notebooks for each row execute function public.set_updated_at();

-- Profil + statistik otomatis saat user mendaftar.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  base text;
begin
  base := coalesce(nullif(new.raw_user_meta_data->>'full_name',''), split_part(coalesce(new.email,'user'), '@', 1));
  insert into public.profiles (id, display_name, username, avatar_url)
  values (new.id, left(base, 60), 'user_' || substr(replace(new.id::text,'-',''), 1, 8), null)
  on conflict (id) do nothing;
  insert into public.user_stats (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Isi untuk user yang sudah ada sebelum skema ini dibuat.
insert into public.profiles (id, display_name, username)
select u.id, left(coalesce(nullif(u.raw_user_meta_data->>'full_name',''), split_part(coalesce(u.email,'user'),'@',1)), 60),
       'user_' || substr(replace(u.id::text,'-',''), 1, 8)
from auth.users u on conflict (id) do nothing;
insert into public.user_stats (user_id) select id from public.profiles on conflict do nothing;

-- Pengguna biasa tidak boleh mengubah status premium sendiri (SQL Editor/service role boleh).
create or replace function public.protect_profile() returns trigger
language plpgsql as $$
begin
  if auth.uid() is not null and new.is_premium is distinct from old.is_premium then
    new.is_premium := old.is_premium;
  end if;
  return new;
end $$;
drop trigger if exists trg_protect_profile on public.profiles;
create trigger trg_protect_profile before update on public.profiles for each row execute function public.protect_profile();

-- Kolom statistik penting hanya boleh diubah lewat fungsi RPC di bawah.
create or replace function public.protect_user_stats() returns trigger
language plpgsql as $$
begin
  if auth.uid() is not null and coalesce(current_setting('app.rpc', true), '') <> 'on' then
    new.total_points    := old.total_points;
    new.total_notebooks := old.total_notebooks;
    new.current_league  := old.current_league;
    new.streak_days     := old.streak_days;
    new.total_diamonds  := old.total_diamonds;
    new.last_quest_date := old.last_quest_date;
  end if;
  return new;
end $$;
drop trigger if exists trg_protect_user_stats on public.user_stats;
create trigger trg_protect_user_stats before update on public.user_stats for each row execute function public.protect_user_stats();

-- Batas jumlah: notebook 50 (premium 1000), folder 50 (premium 500).
create or replace function public.enforce_notebook_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare lim int; cnt int;
begin
  select case when is_premium then 1000 else 50 end into lim from public.profiles where id = new.user_id;
  select count(*) into cnt from public.notebooks where user_id = new.user_id;
  if cnt >= coalesce(lim, 50) then raise exception 'notebook_limit_reached' using errcode = 'P0001'; end if;
  return new;
end $$;
drop trigger if exists trg_notebook_limit on public.notebooks;
create trigger trg_notebook_limit before insert on public.notebooks for each row execute function public.enforce_notebook_limit();

create or replace function public.enforce_folder_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare lim int; cnt int;
begin
  select case when is_premium then 500 else 50 end into lim from public.profiles where id = new.user_id;
  select count(*) into cnt from public.collections where user_id = new.user_id;
  if cnt >= coalesce(lim, 50) then raise exception 'folder_limit_reached' using errcode = 'P0001'; end if;
  return new;
end $$;
drop trigger if exists trg_folder_limit on public.collections;
create trigger trg_folder_limit before insert on public.collections for each row execute function public.enforce_folder_limit();

-- Batas blok audio per notebook: maks. 50 blok kata/bebas dan 50 blok terjemahan (untuk semua paket).
create or replace function public.count_audio_blocks(doc jsonb)
returns table (words int, translations int)
language sql immutable as $$
  select (count(*) filter (where coalesce(b->'attrs'->>'audioType', '') <> 'translation'))::int,
         (count(*) filter (where b->'attrs'->>'audioType' = 'translation'))::int
  from jsonb_path_query(coalesce(doc, '{}'::jsonb), 'strict $.**{1 to last} ? (@.type == "audioBlock")') b
$$;

create or replace function public.enforce_block_limits() returns trigger
language plpgsql as $$
declare nw int; nt int; ow int := 0; ot int := 0;
begin
  select c.words, c.translations into nw, nt from public.count_audio_blocks(new.content) c;
  if tg_op = 'UPDATE' then
    select c.words, c.translations into ow, ot from public.count_audio_blocks(old.content) c;
  end if;
  -- Data lama yang sudah melebihi batas tetap boleh diedit selama tidak bertambah.
  if nw > 50 and nw > ow then raise exception 'word_block_limit_reached' using errcode = 'P0001'; end if;
  if nt > 50 and nt > ot then raise exception 'translation_block_limit_reached' using errcode = 'P0001'; end if;
  return new;
end $$;
drop trigger if exists trg_block_limits on public.notebooks;
create trigger trg_block_limits before insert or update of content on public.notebooks for each row execute function public.enforce_block_limits();

-- Jaga user_stats.total_notebooks tetap akurat.
create or replace function public.sync_notebook_count() returns trigger
language plpgsql security definer set search_path = public as $$
declare uid uuid := coalesce(new.user_id, old.user_id);
begin
  perform set_config('app.rpc', 'on', true);
  update public.user_stats set total_notebooks = (select count(*) from public.notebooks where user_id = uid) where user_id = uid;
  return null;
end $$;
drop trigger if exists trg_notebook_count on public.notebooks;
create trigger trg_notebook_count after insert or delete on public.notebooks for each row execute function public.sync_notebook_count();

-- ---------------------------------------------------------------------
-- 3. FUNGSI RPC (dipanggil dari aplikasi)
-- ---------------------------------------------------------------------

-- Pastikan user punya baris liga minggu ini (naik/turun liga dihitung dari minggu lalu).
create or replace function public.ensure_weekly_entry(p_user_id uuid, p_week_start date)
returns table (league_id int, group_id int, points int)
language plpgsql security definer set search_path = public as $$
declare
  cur public.weekly_leaderboard%rowtype;
  prev public.weekly_leaderboard%rowtype;
  new_league int := 3;
  new_group int := 1;
  rnk int; total int; g int;
begin
  if auth.uid() is null or auth.uid() <> p_user_id then raise exception 'not_allowed'; end if;
  if p_week_start < current_date - 8 or p_week_start > current_date + 1 then raise exception 'invalid_week'; end if;

  select * into cur from public.weekly_leaderboard w where w.user_id = p_user_id and w.week_start = p_week_start;
  if found then return query select cur.league_id, cur.group_id, cur.points; return; end if;

  select * into prev from public.weekly_leaderboard w where w.user_id = p_user_id and w.week_start = p_week_start - 7;
  if found then
    select count(*) into total from public.weekly_leaderboard w
      where w.week_start = prev.week_start and w.league_id = prev.league_id and w.group_id = prev.group_id;
    select count(*) + 1 into rnk from public.weekly_leaderboard w
      where w.week_start = prev.week_start and w.league_id = prev.league_id and w.group_id = prev.group_id
        and (w.points > prev.points or (w.points = prev.points and w.id < prev.id));
    new_league := prev.league_id;
    if prev.points > 0 and rnk <= 3 then new_league := greatest(1, prev.league_id - 1);
    elsif total > 3 and rnk > total - 3 then new_league := least(4, prev.league_id + 1);
    end if;
  end if;

  -- Grup pertama (maks. 30 orang) pada liga tersebut yang masih muat.
  for g in 1..200 loop
    if (select count(*) from public.weekly_leaderboard w where w.week_start = p_week_start and w.league_id = new_league and w.group_id = g) < 30 then
      new_group := g; exit;
    end if;
  end loop;

  insert into public.weekly_leaderboard (user_id, week_start, league_id, group_id, points)
  values (p_user_id, p_week_start, new_league, new_group, 0)
  on conflict (user_id, week_start) do nothing;

  perform set_config('app.rpc', 'on', true);
  update public.user_stats set current_league = new_league where user_id = p_user_id;
  return query select w.league_id, w.group_id, w.points from public.weekly_leaderboard w where w.user_id = p_user_id and w.week_start = p_week_start;
end $$;

create or replace function public.add_leaderboard_points(p_user_id uuid, p_points int, p_week_start date default null)
returns void language plpgsql security definer set search_path = public as $$
declare wk date := coalesce(p_week_start, date_trunc('week', current_date)::date);
begin
  if auth.uid() is null or auth.uid() <> p_user_id then raise exception 'not_allowed'; end if;
  if p_points is null or p_points < 0 or p_points > 600 then raise exception 'invalid_points'; end if;
  perform public.ensure_weekly_entry(p_user_id, wk);
  perform set_config('app.rpc', 'on', true);
  update public.weekly_leaderboard set points = points + p_points where user_id = p_user_id and week_start = wk;
  insert into public.user_stats (user_id, total_points) values (p_user_id, p_points)
  on conflict (user_id) do update set total_points = public.user_stats.total_points + p_points, updated_at = now();
end $$;

create or replace function public.update_user_streak(p_user_id uuid, p_today date)
returns void language plpgsql security definer set search_path = public as $$
declare last date; cur int;
begin
  if auth.uid() is null or auth.uid() <> p_user_id then raise exception 'not_allowed'; end if;
  if p_today < current_date - 1 or p_today > current_date + 1 then raise exception 'invalid_date'; end if;
  insert into public.user_stats (user_id) values (p_user_id) on conflict do nothing;
  select last_quest_date, streak_days into last, cur from public.user_stats where user_id = p_user_id;
  perform set_config('app.rpc', 'on', true);
  if last = p_today then return; end if;
  update public.user_stats
     set streak_days = case when last = p_today - 1 then cur + 1 else 1 end,
         last_quest_date = p_today, updated_at = now()
   where user_id = p_user_id;
end $$;

create or replace function public.count_user_notebooks(p_user_id uuid)
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::int from public.notebooks where user_id = p_user_id;
$$;

create or replace function public.delete_user_account(user_id uuid)
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null or auth.uid() <> delete_user_account.user_id then raise exception 'not_allowed'; end if;
  update public.deletion_requests set status = 'completed' where deletion_requests.user_id = delete_user_account.user_id;
  delete from auth.users where id = delete_user_account.user_id;
end $$;

revoke all on function public.ensure_weekly_entry(uuid, date) from public, anon;
revoke all on function public.add_leaderboard_points(uuid, int, date) from public, anon;
revoke all on function public.update_user_streak(uuid, date) from public, anon;
revoke all on function public.delete_user_account(uuid) from public, anon;
grant execute on function public.ensure_weekly_entry(uuid, date) to authenticated;
grant execute on function public.add_leaderboard_points(uuid, int, date) to authenticated;
grant execute on function public.update_user_streak(uuid, date) to authenticated;
grant execute on function public.delete_user_account(uuid) to authenticated;
grant execute on function public.count_user_notebooks(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.profiles            enable row level security;
alter table public.notebooks           enable row level security;
alter table public.collections         enable row level security;
alter table public.collection_notebooks enable row level security;
alter table public.user_stats          enable row level security;
alter table public.quest_history       enable row level security;
alter table public.weekly_leaderboard  enable row level security;
alter table public.followers           enable row level security;
alter table public.reports             enable row level security;
alter table public.deletion_requests   enable row level security;

-- profiles: nama, username, avatar bisa dilihat siapa saja (untuk liga & profil publik)
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select using (true);
drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- notebooks
drop policy if exists notebooks_select on public.notebooks;
create policy notebooks_select on public.notebooks for select
  using (user_id = auth.uid() or is_public or (is_published and share_id is not null));
drop policy if exists notebooks_insert on public.notebooks;
create policy notebooks_insert on public.notebooks for insert to authenticated with check (user_id = auth.uid());
drop policy if exists notebooks_update on public.notebooks;
create policy notebooks_update on public.notebooks for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists notebooks_delete on public.notebooks;
create policy notebooks_delete on public.notebooks for delete to authenticated using (user_id = auth.uid());

-- collections (folder)
drop policy if exists collections_select on public.collections;
create policy collections_select on public.collections for select using (user_id = auth.uid() or is_published);
drop policy if exists collections_insert on public.collections;
create policy collections_insert on public.collections for insert to authenticated with check (user_id = auth.uid());
drop policy if exists collections_update on public.collections;
create policy collections_update on public.collections for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists collections_delete on public.collections;
create policy collections_delete on public.collections for delete to authenticated using (user_id = auth.uid());

-- collection_notebooks
drop policy if exists cn_select on public.collection_notebooks;
create policy cn_select on public.collection_notebooks for select using (
  exists (select 1 from public.collections c where c.id = collection_id and (c.user_id = auth.uid() or c.is_published)));
drop policy if exists cn_insert on public.collection_notebooks;
create policy cn_insert on public.collection_notebooks for insert to authenticated with check (
  exists (select 1 from public.collections c where c.id = collection_id and c.user_id = auth.uid())
  and exists (select 1 from public.notebooks n where n.id = notebook_id and n.user_id = auth.uid()));
drop policy if exists cn_delete on public.collection_notebooks;
create policy cn_delete on public.collection_notebooks for delete to authenticated using (
  exists (select 1 from public.collections c where c.id = collection_id and c.user_id = auth.uid()));

-- user_stats: terbaca publik (profil publik), diubah hanya milik sendiri (kolom penting dilindungi trigger)
drop policy if exists stats_select on public.user_stats;
create policy stats_select on public.user_stats for select using (true);
drop policy if exists stats_insert on public.user_stats;
create policy stats_insert on public.user_stats for insert to authenticated with check (user_id = auth.uid());
drop policy if exists stats_update on public.user_stats;
create policy stats_update on public.user_stats for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- quest_history
drop policy if exists quest_select on public.quest_history;
create policy quest_select on public.quest_history for select to authenticated using (user_id = auth.uid());
drop policy if exists quest_insert on public.quest_history;
create policy quest_insert on public.quest_history for insert to authenticated with check (user_id = auth.uid());

-- weekly_leaderboard: baca oleh user login; poin hanya naik lewat RPC
drop policy if exists lb_select on public.weekly_leaderboard;
create policy lb_select on public.weekly_leaderboard for select to authenticated using (true);

-- followers
drop policy if exists followers_select on public.followers;
create policy followers_select on public.followers for select using (true);
drop policy if exists followers_insert on public.followers;
create policy followers_insert on public.followers for insert to authenticated with check (follower_id = auth.uid());
drop policy if exists followers_delete on public.followers;
create policy followers_delete on public.followers for delete to authenticated using (follower_id = auth.uid());

-- reports: hanya bisa dikirim (dibaca admin lewat SQL Editor / dashboard)
drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert to authenticated with check (reporter_id = auth.uid());

-- deletion_requests
drop policy if exists del_insert on public.deletion_requests;
create policy del_insert on public.deletion_requests for insert to authenticated with check (user_id = auth.uid());
drop policy if exists del_select on public.deletion_requests;
create policy del_select on public.deletion_requests for select to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- 5. CEK HASIL (opsional): harus mengembalikan 10 tabel & 8 fungsi
-- ---------------------------------------------------------------------
-- select count(*) from information_schema.tables where table_schema='public' and table_name in
--  ('profiles','notebooks','collections','collection_notebooks','user_stats','quest_history','weekly_leaderboard','followers','reports','deletion_requests');
-- select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and proname in
--  ('ensure_weekly_entry','add_leaderboard_points','update_user_streak','count_user_notebooks','delete_user_account','handle_new_user','set_updated_at','count_audio_blocks');
