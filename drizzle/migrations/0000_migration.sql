create type public.app_role as enum ('student','landlord');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  dorm_name text,
  landlord_id uuid references public.profiles(id) on delete set null,
  room_number text,
  monthly_allowance numeric(12,2) not null default 0,
  moved_out boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id)
);
grant select on public.profiles to authenticated;
grant update (full_name, monthly_allowance, room_number, dorm_name) on public.profiles to authenticated;
grant all on public.profiles to service_role;
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;

create or replace function public.my_landlord_id()
returns uuid language sql stable security definer set search_path = public as $$
  select landlord_id from public.profiles where id = auth.uid() $$;

create policy "own role" on public.user_roles for select to authenticated using (user_id = auth.uid());

create policy "view own profile" on public.profiles for select to authenticated using (id = auth.uid());
create policy "landlord views own students" on public.profiles for select to authenticated using (landlord_id = auth.uid());
create policy "student views landlord" on public.profiles for select to authenticated using (id = public.my_landlord_id());
create policy "update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- public dorm list for registration (only id + dorm name + landlord name)
create or replace function public.list_dorms()
returns table(id uuid, dorm_name text, landlord_name text)
language sql stable security definer set search_path = public as $$
  select p.id, p.dorm_name, p.full_name from public.profiles p
  join public.user_roles r on r.user_id = p.id and r.role = 'landlord'
  where coalesce(p.dorm_name,'') <> '' order by p.dorm_name $$;
grant execute on function public.list_dorms() to anon, authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  _role public.app_role := coalesce(nullif(new.raw_user_meta_data->>'role',''),'student')::public.app_role;
  _landlord uuid := nullif(new.raw_user_meta_data->>'landlord_id','')::uuid;
begin
  if _role = 'student' then
    if _landlord is null or not public.has_role(_landlord, 'landlord') then
      raise exception 'Students must select an existing dorm';
    end if;
    if coalesce(new.raw_user_meta_data->>'room_number','') = '' then
      raise exception 'Room number is required';
    end if;
  else
    if coalesce(new.raw_user_meta_data->>'dorm_name','') = '' then
      raise exception 'Dorm name is required';
    end if;
    _landlord := null;
  end if;
  insert into public.profiles (id, full_name, email, dorm_name, landlord_id, room_number)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), coalesce(new.email,''),
    case when _role='landlord' then new.raw_user_meta_data->>'dorm_name' end,
    _landlord,
    case when _role='student' then new.raw_user_meta_data->>'room_number' end);
  insert into public.user_roles (user_id, role) values (new.id, _role);
  if _role = 'landlord' then
    insert into public.landlord_contacts (landlord_id, landlord_name)
    values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''));
  end if;
  return new;
end $$;

create table public.landlord_contacts (
  landlord_id uuid primary key references public.profiles(id) on delete cascade,
  landlord_name text not null default '',
  dorm_location text not null default '',
  phone text not null default '',
  gcash text not null default '',
  facebook text not null default '',
  office_location text not null default '',
  consultation_hours text not null default '',
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.landlord_contacts to authenticated;
grant all on public.landlord_contacts to service_role;
alter table public.landlord_contacts enable row level security;
create policy "landlord manages contact" on public.landlord_contacts for all to authenticated
  using (landlord_id = auth.uid()) with check (landlord_id = auth.uid() and public.has_role(auth.uid(),'landlord'));
create policy "students view contact" on public.landlord_contacts for select to authenticated
  using (landlord_id = public.my_landlord_id());

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.budget_targets (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  category text not null,
  amount numeric(12,2) not null default 0 check (amount >= 0),
  unique (student_id, category)
);
grant select, insert, update, delete on public.budget_targets to authenticated;
grant all on public.budget_targets to service_role;
alter table public.budget_targets enable row level security;
create policy "own budgets" on public.budget_targets for all to authenticated
  using (student_id = auth.uid()) with check (student_id = auth.uid());

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  amount numeric(12,2) not null check (amount > 0),
  category text not null check (category in ('Food','Rent','Electricity','Water','School','Transportation','Other')),
  expense_date date not null default current_date,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.expenses to authenticated;
grant all on public.expenses to service_role;
alter table public.expenses enable row level security;
create policy "own expenses" on public.expenses for all to authenticated
  using (student_id = auth.uid()) with check (student_id = auth.uid() and public.has_role(auth.uid(),'student'));

create table public.bills (
  id uuid primary key default gen_random_uuid(),
  landlord_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  rent numeric(12,2) not null default 0 check (rent >= 0),
  utilities numeric(12,2) not null default 0 check (utilities >= 0),
  due_date date not null,
  paid boolean not null default false,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.bills to authenticated;
grant all on public.bills to service_role;
alter table public.bills enable row level security;
create policy "landlord manages bills" on public.bills for all to authenticated
  using (landlord_id = auth.uid())
  with check (landlord_id = auth.uid() and exists (select 1 from public.profiles s where s.id = student_id and s.landlord_id = auth.uid()));
create policy "student views own bills" on public.bills for select to authenticated using (student_id = auth.uid());

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  landlord_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 150),
  tag text not null default 'General',
  content text not null check (char_length(content) between 1 and 3000),
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.announcements to authenticated;
grant all on public.announcements to service_role;
alter table public.announcements enable row level security;
create policy "landlord manages announcements" on public.announcements for all to authenticated
  using (landlord_id = auth.uid()) with check (landlord_id = auth.uid() and public.has_role(auth.uid(),'landlord'));
create policy "students view announcements" on public.announcements for select to authenticated
  using (landlord_id = public.my_landlord_id());

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  landlord_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  message text not null check (char_length(message) between 1 and 2000),
  anonymous boolean not null default false,
  created_at timestamptz not null default now()
);
grant insert, delete on public.feedback to authenticated;
grant all on public.feedback to service_role;
alter table public.feedback enable row level security;
create policy "student submits feedback" on public.feedback for insert to authenticated
  with check (student_id = auth.uid() and landlord_id = public.my_landlord_id());
create policy "student deletes own feedback" on public.feedback for delete to authenticated using (student_id = auth.uid());

-- feedback wall: hides author identity when anonymous
create or replace function public.feedback_wall()
returns table(id uuid, rating int, message text, anonymous boolean, author_name text, room_number text, is_mine boolean, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select f.id, f.rating, f.message, f.anonymous,
    case when f.anonymous then null else p.full_name end,
    case when f.anonymous then null else p.room_number end,
    f.student_id = auth.uid(), f.created_at
  from public.feedback f join public.profiles p on p.id = f.student_id
  where f.landlord_id = coalesce(public.my_landlord_id(), case when public.has_role(auth.uid(),'landlord') then auth.uid() end)
  order by f.created_at desc $$;
revoke execute on function public.feedback_wall() from anon, public;
grant execute on function public.feedback_wall() to authenticated;

create or replace function public.set_student_moved_out(_student uuid, _moved boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set moved_out = _moved where id = _student and landlord_id = auth.uid();
  if not found then raise exception 'Student not found in your dorm'; end if;
end $$;
revoke execute on function public.set_student_moved_out(uuid, boolean) from anon, public;
grant execute on function public.set_student_moved_out(uuid, boolean) to authenticated;