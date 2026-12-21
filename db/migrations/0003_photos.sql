create table if not exists photos (
  id text primary key,
  plant_id text references plants(id) on delete set null,
  url text not null,
  date date not null,
  note text,
  created_at timestamptz not null default now()
);
