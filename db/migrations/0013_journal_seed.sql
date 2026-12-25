alter table journal_entries add column if not exists seed_id text references seeds(id) on delete set null;

create index if not exists journal_entries_seed_id_idx on journal_entries(seed_id);
