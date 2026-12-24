alter table beds drop constraint if exists beds_layout_valid;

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
    and layout_width >= 1
    and layout_width <= 12
    and layout_height >= 1
    and layout_height <= 100
    and layout_x + case
      when rotation in (90, 270) then layout_height
      else layout_width
    end <= 12
    and layout_y + case
      when rotation in (90, 270) then layout_width
      else layout_height
    end <= 100
  )
);
