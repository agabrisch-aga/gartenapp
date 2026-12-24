alter table gardens add column if not exists grid_columns integer not null default 12;
alter table gardens add column if not exists grid_rows integer not null default 100;

alter table beds drop constraint if exists beds_layout_valid;
alter table garden_paths drop constraint if exists garden_paths_layout_valid;

do $$
begin
  if exists (
    select 1
    from gardens g
    where g.garden_width_m is null
      and g.grid_cell_size_cm is null
      and (
        exists (select 1 from beds b where b.garden_id = g.id and b.layout_x is not null)
        or exists (select 1 from garden_paths p where p.garden_id = g.id and p.layout_x is not null)
      )
  ) then
    raise exception 'Für positionierte Bestandslayouts ohne bisherige Zellengröße ist keine proportionale Umrechnung möglich.';
  end if;

  if exists (
    select 1
    from gardens
    where garden_width_m is not null
      and garden_length_m is not null
      and (
        round(garden_width_m * 100 / 25) not between 1 and 100
        or round(garden_length_m * 100 / 25) not between 1 and 800
      )
  ) then
    raise exception 'Ein vorhandenes Gartenmaß überschreitet die neuen Rastergrenzen von 100 Spalten oder 800 Zeilen.';
  end if;
end $$;

create temporary table grid_migration_gardens on commit drop as
select
  g.id,
  case
    when g.garden_width_m is not null and g.garden_length_m is not null
      then g.garden_width_m * 100 / 12
    else coalesce(g.grid_cell_size_cm, 25)
  end as old_cell_size_cm,
  greatest(
    1,
    round(
      case
        when g.garden_width_m is not null and g.garden_length_m is not null
          then g.garden_width_m * 100 / 25
        else 12 * coalesce(g.grid_cell_size_cm, 25) / 25
      end
    )
  ) as base_columns,
  greatest(
    1,
    round(
      case
        when g.garden_width_m is not null and g.garden_length_m is not null
          then g.garden_length_m * 100 / 25
        else 100 * coalesce(g.grid_cell_size_cm, 25) / 25
      end
    )
  ) as base_rows,
  (select count(*) from beds b where b.garden_id = g.id and b.layout_x is null) as pending_beds,
  (select count(*) from garden_paths p where p.garden_id = g.id and p.layout_x is null) as pending_paths
from gardens g;

create temporary table grid_migration_elements on commit drop as
with source as (
  select
    'bed' as element_type,
    b.id as element_id,
    b.garden_id,
    b.rotation,
    b.layout_x,
    b.layout_y,
    b.layout_width,
    b.layout_height,
    g.old_cell_size_cm
  from beds b
  join grid_migration_gardens g on g.id = b.garden_id
  where b.layout_x is not null
  union all
  select
    'path' as element_type,
    p.id as element_id,
    p.garden_id,
    0 as rotation,
    p.layout_x,
    p.layout_y,
    p.layout_width,
    p.layout_height,
    g.old_cell_size_cm
  from garden_paths p
  join grid_migration_gardens g on g.id = p.garden_id
  where p.layout_x is not null
), boundaries as (
  select
    s.*,
    round(s.layout_x * s.old_cell_size_cm / 25)::integer as new_x,
    round(s.layout_y * s.old_cell_size_cm / 25)::integer as new_y,
    round(
      (
        s.layout_x
        + case when s.rotation in (90, 270) then s.layout_height else s.layout_width end
      ) * s.old_cell_size_cm / 25
    )::integer as raw_x_end,
    round(
      (
        s.layout_y
        + case when s.rotation in (90, 270) then s.layout_width else s.layout_height end
      ) * s.old_cell_size_cm / 25
    )::integer as raw_y_end
  from source s
), sized as (
  select
    b.*,
    case
      when b.rotation in (90, 270) then greatest(1, b.raw_y_end - b.new_y)
      else greatest(1, b.raw_x_end - b.new_x)
    end as new_layout_width,
    case
      when b.rotation in (90, 270) then greatest(1, b.raw_x_end - b.new_x)
      else greatest(1, b.raw_y_end - b.new_y)
    end as new_layout_height
  from boundaries b
)
select
  element_type,
  element_id,
  garden_id,
  rotation,
  new_x,
  new_y,
  new_layout_width,
  new_layout_height,
  new_x + case
    when rotation in (90, 270) then new_layout_height
    else new_layout_width
  end as new_x_end,
  new_y + case
    when rotation in (90, 270) then new_layout_width
    else new_layout_height
  end as new_y_end
from sized;

update beds b
set
  layout_x = e.new_x,
  layout_y = e.new_y,
  layout_width = e.new_layout_width,
  layout_height = e.new_layout_height
from grid_migration_elements e
where e.element_type = 'bed'
  and e.element_id = b.id
  and e.garden_id = b.garden_id;

update garden_paths p
set
  layout_x = e.new_x,
  layout_y = e.new_y,
  layout_width = e.new_layout_width,
  layout_height = e.new_layout_height
from grid_migration_elements e
where e.element_type = 'path'
  and e.element_id = p.id
  and e.garden_id = p.garden_id;

create temporary table grid_migration_bounds on commit drop as
select
  g.id,
  greatest(g.base_columns, coalesce(max(e.new_x_end), 0)) as needed_columns,
  greatest(
    g.base_rows,
    coalesce(max(e.new_y_end), 0) + 2 * (g.pending_beds + g.pending_paths)
  ) as needed_rows
from grid_migration_gardens g
left join grid_migration_elements e on e.garden_id = g.id
group by g.id, g.base_columns, g.base_rows, g.pending_beds, g.pending_paths;

do $$
begin
  if exists (
    select 1
    from grid_migration_bounds
    where needed_columns not between 1 and 100
      or needed_rows not between 1 and 800
  ) then
    raise exception 'Die proportionale Umrechnung überschreitet die Rastergrenzen von 100 Spalten oder 800 Zeilen.';
  end if;
end $$;

update gardens g
set
  grid_columns = b.needed_columns::integer,
  grid_rows = b.needed_rows::integer,
  grid_cell_size_cm = 25
from grid_migration_bounds b
where b.id = g.id;

alter table gardens alter column grid_cell_size_cm set default 25;
alter table gardens alter column grid_cell_size_cm set not null;
alter table gardens drop constraint if exists gardens_grid_cell_size_valid;
alter table gardens add constraint gardens_grid_cell_size_valid check (grid_cell_size_cm = 25);

do $$
begin
  if exists (
    select 1
    from grid_migration_elements e1
    join grid_migration_elements e2
      on e1.garden_id = e2.garden_id
      and (e1.element_type || ':' || e1.element_id) < (e2.element_type || ':' || e2.element_id)
      and e1.new_x < e2.new_x_end
      and e1.new_x_end > e2.new_x
      and e1.new_y < e2.new_y_end
      and e1.new_y_end > e2.new_y
  ) then
    raise exception 'Die proportionale Umrechnung würde Beete oder Wege überlappen lassen.';
  end if;
end $$;

alter table gardens add constraint gardens_grid_columns_valid check (grid_columns between 1 and 100);
alter table gardens add constraint gardens_grid_rows_valid check (grid_rows between 1 and 800);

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
    and round(garden_width_m * 100 / 25) between 1 and 100
    and round(garden_length_m * 100 / 25) between 1 and 800
  )
);

alter table beds add constraint beds_layout_valid check (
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
    and layout_x < 100
    and layout_y >= 0
    and layout_y < 800
    and layout_width >= 1
    and layout_width <= 100
    and layout_height >= 1
    and layout_height <= 800
    and layout_x + case
      when rotation in (90, 270) then layout_height
      else layout_width
    end <= 100
    and layout_y + case
      when rotation in (90, 270) then layout_width
      else layout_height
    end <= 800
  )
);

alter table garden_paths add constraint garden_paths_layout_valid check (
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
    and layout_x < 100
    and layout_y >= 0
    and layout_y < 800
    and layout_width >= 1
    and layout_width <= 100
    and layout_height >= 1
    and layout_height <= 800
    and layout_x + layout_width <= 100
    and layout_y + layout_height <= 800
  )
);
