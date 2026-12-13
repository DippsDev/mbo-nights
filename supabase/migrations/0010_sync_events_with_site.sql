-- Make events and ticket tiers match src/data.ts (Dec 2026):
--   night-01 FEED THE STREETS is at Red Room (venue-05), not G-West.
--   night-02 THE LOUD HOUSE is free entry: General P0 for 80; VIP goes through
--     booking requests (0009), so its paid VIP tier is removed.
--   night-03 / night-04 are "Coming soon" on the site: off sale until announced.
-- Tiers are only removed when no order uses them, like 0008.

update public.events set venue = 'Red Room' where id = 'night-01';

update public.events
set title = 'THE LOUD HOUSE - ALL WHITE EDITION', date_label = '18 Dec 2026',
    time_label = '18:00', venue = 'Red Room'
where id = 'night-02';

update public.ticket_tiers set price = 0, capacity = 80
where event_id = 'night-02' and id = 'general';

delete from public.ticket_tiers t
where t.event_id = 'night-02' and t.id = 'vip'
  and not exists (
    select 1 from public.order_lines l where l.event_id = t.event_id and l.tier_id = t.id
  );

update public.events set on_sale = false where id in ('night-03', 'night-04');
