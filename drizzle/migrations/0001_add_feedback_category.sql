alter table public.feedback add column category text not null default 'General';

drop function public.feedback_wall();
create function public.feedback_wall()
returns table(id uuid, rating int, message text, anonymous boolean, author_name text, room_number text, is_mine boolean, created_at timestamptz, category text)
language sql stable security definer set search_path = public as $$
  select f.id, f.rating, f.message, f.anonymous,
    case when f.anonymous then null else p.full_name end,
    case when f.anonymous then null else p.room_number end,
    f.student_id = auth.uid(), f.created_at, f.category
  from public.feedback f join public.profiles p on p.id = f.student_id
  where f.landlord_id = coalesce(public.my_landlord_id(), case when public.has_role(auth.uid(),'landlord') then auth.uid() end)
  order by f.created_at desc $$;
revoke execute on function public.feedback_wall() from anon, public;
grant execute on function public.feedback_wall() to authenticated;