--CANTIDAD DE LA DESPENSA

alter table pantry_items
  add column unit text not null default 'un' check (unit in ('un', 'lt', 'kg'));

update pantry_items set unit = case
  when quantity ~* '(litro|\ylts?\y|\yl\y)' then 'lt'
  when quantity ~* '(kilo|\ykgs?\y)' then 'kg'
  else 'un'
end
where quantity is not null;

alter table pantry_items
  alter column quantity type numeric using
    nullif(replace(substring(quantity from '[0-9]+(?:[.,][0-9]+)?'), ',', '.'), '')::numeric;

update pantry_items set quantity = null where quantity <= 0;

alter table pantry_items
  add constraint pantry_items_quantity_check check (quantity > 0);
