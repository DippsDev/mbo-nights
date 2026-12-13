-- FEED THE STREETS (night-01) is sold out: shrink each tier's capacity to the
-- tickets already held, so remaining = 0 everywhere (checkout, sales page).
update public.ticket_tiers t
set capacity = public._held(t.event_id, t.id)
where t.event_id = 'night-01';

-- THE LOUD HOUSE (night-02) VIP: at most 80 guests accepted, counted as the
-- party sizes of confirmed bookings. Null = no cap.
alter table public.events add column if not exists vip_capacity integer check (vip_capacity >= 0);
comment on column public.events.vip_capacity is 'Most VIP guests (sum of confirmed booking party sizes) an event accepts. Null = no cap.';
update public.events set vip_capacity = 80 where id = 'night-02';

create or replace function public._vip_left(p_event text)
returns integer
language sql stable
set search_path = public
as $$
  select e.vip_capacity - coalesce((
    select sum(b.party_size) from bookings b
    where b.event_id = e.id and b.status = 'confirmed'), 0)::integer
  from events e where e.id = p_event;
$$;
revoke all on function public._vip_left(text) from public, anon, authenticated;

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

  insert into bookings (ref, event_id, name, phone, party_size, note)
  values ('B' || _code(5), p_event, v_name, v_phone, p_party, v_note)
  returning * into v_row;
  return _booking_json(v_row);
end $$;

create or replace function public.admin_set_booking(p_ref text, p_status text)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_row  bookings;
  v_left integer;
begin
  if not is_admin() then perform _fail('Not allowed.'); end if;
  if p_status not in ('new', 'confirmed', 'declined') then perform _fail('Unknown status.'); end if;

  select * into v_row from bookings where ref = upper(btrim(p_ref)) for update;
  if v_row.id is null then perform _fail('Booking not found.'); end if;

  if p_status = 'confirmed' and v_row.status <> 'confirmed' then
    -- Serialize confirms per event so two admins can't overshoot the cap.
    perform 1 from events where id = v_row.event_id for update;
    v_left := _vip_left(v_row.event_id);
    if v_left is not null and v_row.party_size > v_left then
      perform _fail(format('VIP cap reached: only %s spots left, this party is %s.', greatest(v_left, 0), v_row.party_size));
    end if;
  end if;

  update bookings
  set status = p_status, resolved_at = case when p_status = 'new' then null else now() end
  where id = v_row.id
  returning * into v_row;
  return _booking_json(v_row);
end $$;
