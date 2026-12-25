create table if not exists google_calendar_connections (
  user_id text primary key references users(id) on delete cascade,
  refresh_ciphertext text not null,
  refresh_iv text not null,
  refresh_auth_tag text not null,
  key_version integer not null default 1,
  scope text not null,
  calendar_id text,
  calendar_summary text,
  last_sync_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists google_calendar_sync_entries (
  reminder_id text primary key,
  user_id text not null references users(id) on delete cascade,
  google_event_id text not null,
  calendar_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists google_calendar_sync_entries_user_id_idx on google_calendar_sync_entries(user_id);
