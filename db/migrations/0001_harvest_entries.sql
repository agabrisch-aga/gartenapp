create table if not exists harvest_entries (
  id text primary key,
  plant_id text not null references plants(id) on delete cascade,
  date date not null,
  quantity double precision not null,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists harvest_entries_date_idx on harvest_entries(date);
create index if not exists harvest_entries_plant_id_idx on harvest_entries(plant_id);
