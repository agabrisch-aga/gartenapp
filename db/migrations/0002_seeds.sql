create table if not exists seeds (
  id text primary key,
  name text not null,
  quantity integer not null default 1,
  expiry date,
  location text,
  created_at timestamptz not null default now()
);
