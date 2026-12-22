create table if not exists users (
  id text primary key,
  email text not null,
  password_hash text not null,
  display_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists users_email_lower_unique on users(lower(email));

create table if not exists gardens (
  id text primary key,
  owner_id text not null references users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists gardens_owner_unique on gardens(owner_id);

create table if not exists sessions (
  token_hash text primary key,
  user_id text not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_user_id_idx on sessions(user_id);
create index if not exists sessions_expires_at_idx on sessions(expires_at);

create table if not exists user_secrets (
  user_id text primary key references users(id) on delete cascade,
  ciphertext text not null,
  iv text not null,
  auth_tag text not null,
  key_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table beds add column if not exists garden_id text references gardens(id) on delete cascade;
alter table plants add column if not exists garden_id text references gardens(id) on delete cascade;
alter table reminders add column if not exists garden_id text references gardens(id) on delete cascade;
alter table journal_entries add column if not exists garden_id text references gardens(id) on delete cascade;
alter table harvest_entries add column if not exists garden_id text references gardens(id) on delete cascade;
alter table seeds add column if not exists garden_id text references gardens(id) on delete cascade;
alter table photos add column if not exists garden_id text references gardens(id) on delete cascade;

create index if not exists beds_garden_id_idx on beds(garden_id);
create index if not exists plants_garden_id_idx on plants(garden_id);
create index if not exists reminders_garden_id_idx on reminders(garden_id);
create index if not exists journal_entries_garden_id_idx on journal_entries(garden_id);
create index if not exists harvest_entries_garden_id_idx on harvest_entries(garden_id);
create index if not exists seeds_garden_id_idx on seeds(garden_id);
create index if not exists photos_garden_id_idx on photos(garden_id);
