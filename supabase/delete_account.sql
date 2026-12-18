-- notecatus: khusus fitur hapus akun.
-- Aman dijalankan berulang; data dan tabel lain tidak diubah.
-- Cara pakai: Supabase > SQL Editor > New query > paste semua > Run.

create table if not exists public.deletion_requests (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null,
  email        text,
  reason       text,
  status       text not null default 'pending',
  requested_at timestamptz not null default now()
);

create or replace function public.delete_user_account(user_id uuid)
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null or auth.uid() <> delete_user_account.user_id then
    raise exception 'not_allowed';
  end if;
  update public.deletion_requests set status = 'completed'
    where deletion_requests.user_id = delete_user_account.user_id;
  delete from auth.users where id = delete_user_account.user_id;
end $$;

revoke all on function public.delete_user_account(uuid) from public, anon;
grant execute on function public.delete_user_account(uuid) to authenticated;

alter table public.deletion_requests enable row level security;
drop policy if exists del_insert on public.deletion_requests;
create policy del_insert on public.deletion_requests for insert to authenticated with check (user_id = auth.uid());
drop policy if exists del_select on public.deletion_requests;
create policy del_select on public.deletion_requests for select to authenticated using (user_id = auth.uid());
