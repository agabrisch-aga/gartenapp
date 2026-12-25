alter table plants add column if not exists bed_until date;

alter table plants drop constraint if exists plants_bed_until_check;
alter table plants add constraint plants_bed_until_check check (
  bed_until is null or bed_until >= planted
);
