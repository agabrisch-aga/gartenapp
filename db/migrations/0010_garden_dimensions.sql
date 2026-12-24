alter table gardens add column if not exists garden_width_m double precision;
alter table gardens add column if not exists garden_length_m double precision;

alter table gardens drop constraint if exists gardens_dimensions_valid;

alter table gardens add constraint gardens_dimensions_valid check (
  (
    garden_width_m is null
    and garden_length_m is null
  )
  or (
    garden_width_m is not null
    and garden_length_m is not null
    and garden_width_m > 0
    and garden_length_m > 0
    and garden_width_m * 100 / 12 between 5 and 200
    and round(garden_length_m * 12 / garden_width_m) between 1 and 100
  )
);
