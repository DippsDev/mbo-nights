-- Grant admin to dippsinbox@gmail.com. No-op until that user has signed in once (auth.users row exists).
insert into public.admins (user_id)
select id from auth.users where lower(email) = 'dippsinbox@gmail.com'
on conflict (user_id) do nothing;
