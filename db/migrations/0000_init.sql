create table if not exists beds (
  id text primary key,
  name text not null,
  color text not null default '#059669',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists plants (
  id text primary key,
  name text not null,
  emoji text not null default '🌱',
  bed_id text not null references beds(id) on delete cascade,
  planted date not null,
  harvest_start date,
  harvest_end date,
  water_needs text not null default 'mittel',
  status text not null default 'gepflanzt',
  sun_need text,
  spacing text,
  companion text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists reminders (
  id text primary key,
  title text not null,
  date date not null,
  type text not null,
  done boolean not null default false,
  priority text not null default 'normal',
  created_at timestamptz not null default now()
);

create table if not exists journal_entries (
  id text primary key,
  plant_id text references plants(id) on delete set null,
  date date not null,
  title text not null,
  content text not null,
  mood text,
  created_at timestamptz not null default now()
);
