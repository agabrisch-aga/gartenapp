alter table beds add column if not exists layout_x integer;
alter table beds add column if not exists layout_y integer;
alter table beds add column if not exists layout_width integer;
alter table beds add column if not exists layout_height integer;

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
    and layout_x < 12
    and layout_y >= 0
    and layout_y < 100
    and layout_width >= 3
    and layout_width <= 12
    and layout_height >= 1
    and layout_height <= 12
    and layout_x + layout_width <= 12
    and layout_y + layout_height <= 100
  )
);
