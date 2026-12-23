alter table gardens add column if not exists location_label text;
alter table gardens add column if not exists location_lat double precision;
alter table gardens add column if not exists location_lon double precision;

alter table gardens drop constraint if exists gardens_location_valid;

alter table gardens add constraint gardens_location_valid check (
  (
    location_label is null
    and location_lat is null
    and location_lon is null
  )
  or (
    location_label is not null
    and char_length(btrim(location_label)) between 1 and 120
    and location_lat is not null
    and location_lon is not null
    and location_lat between -90 and 90
    and location_lon between -180 and 180
  )
);
