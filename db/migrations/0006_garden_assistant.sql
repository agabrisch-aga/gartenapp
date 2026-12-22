alter table gardens add column if not exists grid_cell_size_cm integer;

alter table gardens add constraint gardens_grid_cell_size_valid check (
  grid_cell_size_cm is null or (grid_cell_size_cm >= 5 and grid_cell_size_cm <= 200)
);

alter table beds add column if not exists sun_exposure text;
alter table beds add column if not exists soil_moisture text;
alter table beds add column if not exists soil_type text;

alter table beds add constraint beds_sun_exposure_valid check (
  sun_exposure is null or sun_exposure in ('sonnig', 'halbschattig', 'schattig')
);

alter table beds add constraint beds_soil_moisture_valid check (
  soil_moisture is null or soil_moisture in ('trocken', 'normal', 'feucht', 'nass')
);

create table if not exists garden_paths (
  id text primary key,
  garden_id text not null references gardens(id) on delete cascade,
  name text not null,
  surface text not null default 'erde',
  layout_x integer,
  layout_y integer,
  layout_width integer,
  layout_height integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint garden_paths_surface_valid check (
    surface in ('erde', 'kies', 'rasen', 'pflaster')
  ),
  constraint garden_paths_layout_valid check (
    (
      layout_x is null
      and layout_y is null
      and layout_width is null
      and layout_height is null
    )
    or (
      layout_x is not null
      and layout_y is not null
      and layout_width is not null
      and layout_height is not null
      and layout_x >= 0
      and layout_x < 12
      and layout_y >= 0
      and layout_y < 100
      and layout_width >= 1
      and layout_width <= 12
      and layout_height >= 1
      and layout_height <= 12
      and layout_x + layout_width <= 12
      and layout_y + layout_height <= 100
    )
  )
);

create index if not exists garden_paths_garden_id_idx on garden_paths(garden_id);
