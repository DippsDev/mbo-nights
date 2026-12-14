-- VIP bookings collect the guest's email, so the `set-booking` edge function can
-- email them when an admin accepts or declines the request.
-- Older rows have no email (nullable); new requests must give one.

alter table public.bookings add column if not exists email text;

create or replace function public._booking_json(b public.bookings)
returns jsonb
language sql stable
set search_path = public
as $$
  select jsonb_build_object(
    'ref', b.ref, 'eventId', b.event_id, 'title', e.title,
    'name', b.name, 'phone', b.phone, 'email', b.email, 'partySize', b.party_size, 'note', b.note,
    'status', b.status, 'createdAt', b.created_at, 'resolvedAt', b.resolved_at)
  from events e where e.id = b.event_id;
$$;

drop function if exists public.create_booking(text, text, text, integer, text);

create or replace function public.create_booking(
  p_event text, p_name text, p_phone text, p_email text, p_party integer, p_note text
)
returns jsonb
language plpgsql volatile security definer
set search_path = public, extensions
as $$
declare
  v_name  text := btrim(coalesce(p_name, ''));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_note  text := nullif(btrim(coalesce(p_note, '')), '');
  v_left  integer;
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
  if length(v_email) > 200 or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
    perform _fail('Enter a valid email.');
  end if;
  if p_party is null or p_party < 1 or p_party > 30 then
    perform _fail('Party size must be between 1 and 30.');
  end if;
  if length(coalesce(v_note, '')) > 300 then
    perform _fail('Keep the note under 300 characters.');
  end if;

  v_left := _vip_left(p_event);
  if v_left is not null and v_left <= 0 then
    perform _fail('VIP is full for this event.');
  end if;
  if v_left is not null and p_party > v_left then
    perform _fail(format('Only %s VIP spots left.', v_left));
  end if;

  -- Each request emails staff, so cap how fast requests can come in.
  if (select count(*) from bookings where phone = v_phone and created_at > now() - interval '1 hour') >= 3 then
    perform _fail('You’ve sent 3 requests in the last hour. We’ll be in touch.');
  end if;
  if (select count(*) from bookings where created_at > now() - interval '10 minutes') >= 30 then
    perform _fail('Lots of requests right now. Try again in a few minutes.');
  end if;

  insert into bookings (ref, event_id, name, phone, email, party_size, note)
  values ('B' || _code(5), p_event, v_name, v_phone, v_email, p_party, v_note)
  returning * into v_row;
  return _booking_json(v_row);
end $$;

grant execute on function public.create_booking(text, text, text, text, integer, text) to anon, authenticated;
