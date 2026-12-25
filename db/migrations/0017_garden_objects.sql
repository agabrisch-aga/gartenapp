alter table garden_paths add column if not exists object_type text not null default 'path';
alter table garden_paths add column if not exists volume_liters double precision;
alter table garden_paths add column if not exists color text not null default '#D7CDBB';
alter table garden_paths add column if not exists rotation integer not null default 0;
alter table garden_paths add column if not exists container_bed_id text;
alter table garden_paths add column if not exists container_object_id text;

alter table garden_paths drop constraint if exists garden_paths_container_bed_fk;
alter table garden_paths add constraint garden_paths_container_bed_fk foreign key (container_bed_id) references beds(id) on delete cascade;
alter table garden_paths drop constraint if exists garden_paths_container_object_fk;
alter table garden_paths add constraint garden_paths_container_object_fk foreign key (container_object_id) references garden_paths(id) on delete cascade;

alter table garden_paths drop constraint if exists garden_paths_object_type_check;
alter table garden_paths add constraint garden_paths_object_type_check check (
  object_type in ('path', 'greenhouse', 'plant_sack', 'pot', 'compost', 'barrel')
);

alter table garden_paths drop constraint if exists garden_paths_volume_check;
alter table garden_paths add constraint garden_paths_volume_check check (
  (object_type in ('plant_sack', 'pot', 'barrel') and volume_liters is not null and volume_liters > 0)
  or (object_type in ('path', 'greenhouse', 'compost') and volume_liters is null)
);

alter table garden_paths drop constraint if exists garden_paths_container_check;
alter table garden_paths add constraint garden_paths_container_check check (
  (object_type = 'plant_sack' and (container_bed_id is null or container_object_id is null))
  or (object_type <> 'plant_sack' and container_bed_id is null and container_object_id is null)
);
