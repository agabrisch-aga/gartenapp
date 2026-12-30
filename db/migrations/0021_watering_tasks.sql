alter table beds add column if not exists watering_enabled boolean not null default true;

create table if not exists watering_tasks (
  id text primary key,
  garden_id text not null references gardens(id) on delete cascade,
  bed_id text not null references beds(id) on delete cascade,
  date date not null,
  liters double precision not null,
  status text not null default 'open' check (status in ('open', 'done', 'skipped')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists watering_tasks_garden_bed_date_unique on watering_tasks(garden_id, bed_id, date);
create index if not exists watering_tasks_garden_date_idx on watering_tasks(garden_id, date);
