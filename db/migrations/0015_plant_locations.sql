alter table plants add column if not exists location_type text not null default 'beet';
alter table plants alter column bed_id drop not null;

alter table plants drop constraint if exists plants_location_type_check;
alter table plants add constraint plants_location_type_check check (
  (location_type = 'beet' and bed_id is not null)
  or (location_type in ('fruehbeet', 'topf', 'anzucht') and bed_id is null)
);
