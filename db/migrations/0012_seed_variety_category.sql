alter table seeds add column if not exists category text;
alter table seeds add column if not exists variety text;

alter table plants add column if not exists category text;
alter table plants add column if not exists variety text;
alter table plants add column if not exists seed_id text references seeds(id) on delete set null;

create index if not exists plants_seed_id_idx on plants(seed_id);
