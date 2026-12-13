-- VIP booking requests. Guests send a request from the event page instead of
-- messaging a staff member's personal WhatsApp; admins see and answer it in
-- /admin/bookings. The `create-booking` edge function calls create_booking and
-- emails staff an alert.
--
-- Same security model as 0001: RLS on, no policies, everything via functions.

create table if not exists public.bookings (
  id          uuid primary key default gen_random_uuid(),
  ref         text not null unique,
  event_id    text not null references public.events (id),
  name        text not null,
  phone       text not null,
  party_size  integer not null,
  note        text,
  status      text not null default 'new' check (status in ('new', 'confirmed', 'declined')),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists bookings_phone_at on public.bookings (phone, created_at);
alter table public.bookings enable row level security;

create or replace function public._booking_json(b public.bookings)
returns jsonb
language sql stable
set search_path = public
as $$
  select jsonb_build_object(
    'ref', b.ref, 'eventId', b.event_id, 'title', e.title,
    'name', b.name, 'phone', b.phone, 'partySize', b.party_size, 'note', b.note,
    'status', b.status, 'createdAt', b.created_at, 'resolvedAt', b.resolved_at)
  from events e where e.id = b.event_id;
$$;

create or replace function public.create_booking(
  p_event text, p_name text, p_phone text, p_party integer, p_note text
)
returns jsonb
language plpgsql volatile security definer
set search_path = public, extensions
as $$
declare
  v_name  text := btrim(coalesce(p_name, ''));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_note  text := nullif(btrim(coalesce(p_note, '')), '');
  v_row   bookings;
begin
  if v_phone like '267%' and length(v_phone) > 8 then v_phone := substr(v_phone, 4); end if;

  if not exists (select 1 from events where id = p_event) then
    perform _fail('This event isn’t taking bookings.');
  end if;
  if length(v_name) < 2 or length(v_name) > 80 then
    perform _fail('Enter the name the booking should be under.');
  end if;
  if v_phone !~ '^\d{8}$' then
    perform _fail('Enter an 8-digit Botswana cell number.');
  end if;
  if p_party is null or p_party < 1 or p_party > 30 then
    perform _fail('Party size must be between 1 and 30.');
  end if;
  if length(coalesce(v_note, '')) > 300 then
    perform _fail('Keep the note under 300 characters.');
  end if;

  -- Each request emails staff, so cap how fast requests can come in.
  if (select count(*) from bookings where phone = v_phone and created_at > now() - interval '1 hour') >= 3 then
    perform _fail('You’ve sent 3 requests in the last hour. We’ll be in touch.');
  end if;
  if (select count(*) from bookings where created_at > now() - interval '10 minutes') >= 30 then
    perform _fail('Lots of requests right now. Try again in a few minutes.');
  end if;

  insert into bookings (ref, event_id, name, phone, party_size, note)
  values ('B' || _code(5), p_event, v_name, v_phone, p_party, v_note)
  returning * into v_row;
  return _booking_json(v_row);
end $$;

create or replace function public.admin_list_bookings()
returns jsonb
language plpgsql stable security definer
set search_path = public
as $$
begin
  if not is_admin() then perform _fail('Not allowed.'); end if;
  return coalesce((
    select jsonb_agg(_booking_json(b) order by b.created_at desc)
    from (select * from bookings order by created_at desc limit 500) b
  ), '[]'::jsonb);
end $$;

create or replace function public.admin_set_booking(p_ref text, p_status text)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare v_row bookings;
begin
  if not is_admin() then perform _fail('Not allowed.'); end if;
  if p_status not in ('new', 'confirmed', 'declined') then perform _fail('Unknown status.'); end if;
  update bookings
  set status = p_status, resolved_at = case when p_status = 'new' then null else now() end
  where ref = upper(btrim(p_ref))
  returning * into v_row;
  if v_row.id is null then perform _fail('Booking not found.'); end if;
  return _booking_json(v_row);
end $$;

revoke all on function public._booking_json(public.bookings) from public, anon, authenticated;
grant execute on function public.create_booking(text, text, text, integer, text) to anon, authenticated;
grant execute on function public.admin_list_bookings()            to authenticated;
grant execute on function public.admin_set_booking(text, text)    to authenticated;
