create table if not exists app_users (
    id serial primary key,
    user_id text not null unique,
    password_hash text not null,
    display_name text,
    created_at timestamptz not null default now()
);

-- Create users with a BCrypt password hash.
-- Generate a hash from the development API, then insert it here:
-- POST http://localhost:5088/api/dev/password-hash
-- Body: { "password": "YourPassword@123" }
--
-- insert into app_users (user_id, password_hash, display_name)
-- values ('admin', 'PASTE_GENERATED_HASH_HERE', 'Admin User')
-- on conflict (user_id) do nothing;
