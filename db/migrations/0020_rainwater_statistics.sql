alter table gardens add column if not exists rainwater_roof_area_m2 double precision;
alter table gardens add column if not exists rainwater_tank_capacity_liters double precision;
alter table gardens add column if not exists rainwater_runoff_coefficient double precision;

alter table gardens drop constraint if exists gardens_rainwater_settings_check;
alter table gardens add constraint gardens_rainwater_settings_check check (
  (
    rainwater_roof_area_m2 is null
    and rainwater_tank_capacity_liters is null
    and rainwater_runoff_coefficient is null
  )
  or (
    rainwater_roof_area_m2 is not null
    and rainwater_tank_capacity_liters is not null
    and rainwater_runoff_coefficient is not null
    and rainwater_roof_area_m2 > 0
    and rainwater_roof_area_m2 <= 100000
    and rainwater_tank_capacity_liters > 0
    and rainwater_tank_capacity_liters <= 10000000
    and rainwater_runoff_coefficient >= 0.1
    and rainwater_runoff_coefficient <= 1
  )
);
