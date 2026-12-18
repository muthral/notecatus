-- notecatus v6: jalankan seluruh file ini sekali di Supabase > SQL Editor. Aman diulang.

-- 1) "Tampil di profil" untuk folder, terpisah dari link share
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='collections' and column_name='show_on_profile') then
    alter table public.collections add column show_on_profile boolean not null default false;
    update public.collections set show_on_profile = is_published where is_published;
    update public.notebooks set is_public = false, public_source = 'individual' where public_source = 'collection';
  end if;
end $$;

drop policy if exists collections_select on public.collections;
create policy collections_select on public.collections for select
  using (user_id = auth.uid() or show_on_profile or (is_published and share_id is not null));

drop policy if exists cn_select on public.collection_notebooks;
create policy cn_select on public.collection_notebooks for select using (
  exists (select 1 from public.collections c where c.id = collection_id
    and (c.user_id = auth.uid() or c.show_on_profile or (c.is_published and c.share_id is not null))));

-- Fungsi pembantu (melewati RLS) supaya aturan notebooks tidak berputar ke collection_notebooks
create or replace function public.notebook_in_shared_folder(nb uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.collection_notebooks cn
    join public.collections c on c.id = cn.collection_id
    join public.notebooks n on n.id = cn.notebook_id and n.user_id = c.user_id
    where cn.notebook_id = nb and (c.show_on_profile or (c.is_published and c.share_id is not null)));
$$;

drop policy if exists notebooks_select on public.notebooks;
create policy notebooks_select on public.notebooks for select using (
  user_id = auth.uid() or is_public or (is_published and share_id is not null)
  or public.notebook_in_shared_folder(id));

-- 2) Username "notecatus" khusus akun notecatus@gmail.com
create or replace function public.reserve_official_username()
returns trigger language plpgsql security definer set search_path = public, auth as $$
begin
  if new.username = 'notecatus'
     and not exists (select 1 from auth.users u where u.id = new.id and lower(u.email) = 'notecatus@gmail.com') then
    if tg_op = 'INSERT' then
      new.username := 'user_' || substr(replace(new.id::text, '-', ''), 1, 10);
    else
      raise exception 'username_reserved' using errcode = '23505';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists reserve_official_username on public.profiles;
create trigger reserve_official_username before insert or update of username on public.profiles
  for each row execute function public.reserve_official_username();

update public.profiles set username = 'user_' || substr(replace(id::text, '-', ''), 1, 10)
  where username = 'notecatus'
    and id not in (select id from auth.users where lower(email) = 'notecatus@gmail.com');

-- Jadikan akun resmi (berlaku kalau akun notecatus@gmail.com sudah daftar)
update public.profiles set username = 'notecatus', display_name = 'notecatus'
  where id in (select id from auth.users where lower(email) = 'notecatus@gmail.com');

-- 3) Premium untuk @muthia
update public.profiles set is_premium = true where username = 'muthia';

-- Cek hasil: harus muncul baris muthia (is_premium = true)
select username, is_premium from public.profiles where username in ('muthia', 'notecatus');
