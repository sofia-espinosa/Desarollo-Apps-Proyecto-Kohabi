--ADMINISTRADOR

create function es_admin(hid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from household_members
    where household_id = hid and user_id = auth.uid() and role = 'admin'
  );
$$;

drop policy "salir del hogar" on household_members;
create policy "salir o eliminar integrantes" on household_members for delete to authenticated
  using (user_id = auth.uid() or es_admin(household_id));

drop policy "editar mi hogar" on households;
create policy "editar mi hogar" on households for update to authenticated
  using (es_admin(id)) with check (es_admin(id));

create function transferir_admin(hid uuid, nuevo uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_admin(hid) then
    raise exception 'Solo el administrador puede traspasar el rol';
  end if;
  if not exists (select 1 from household_members where household_id = hid and user_id = nuevo) then
    raise exception 'Esa persona no pertenece al hogar';
  end if;
  update household_members set role = 'admin' where household_id = hid and user_id = nuevo;
  update household_members set role = 'member' where household_id = hid and user_id = auth.uid();
end;
$$;

revoke execute on function transferir_admin(uuid, uuid) from public, anon;
grant execute on function transferir_admin(uuid, uuid) to authenticated;

--MONEDA DEL HOGAR

alter table households
  add column currency text not null default 'CLP'
  check (currency in ('CLP', 'USD', 'EUR', 'MXN', 'ARS', 'PEN', 'COP'));

--SUELDOS

create table incomes (
  user_id uuid primary key default auth.uid() references profiles (id) on delete cascade,
  amount integer not null check (amount > 0),
  updated_at timestamptz not null default now()
);

alter table incomes enable row level security;
grant select, insert, update, delete on incomes to authenticated;

create policy "solo mi sueldo" on incomes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create function proporciones_sueldo(hid uuid) returns table (user_id uuid, porcentaje numeric)
language sql stable security definer set search_path = public as $$
  select m.user_id, round(i.amount * 100.0 / sum(i.amount) over (), 4)
  from household_members m
  join incomes i on i.user_id = m.user_id
  where m.household_id = hid and is_member(hid);
$$;

revoke execute on function proporciones_sueldo(uuid) from public, anon;
grant execute on function proporciones_sueldo(uuid) to authenticated;

alter table bills drop constraint bills_split_mode_check;
alter table bills
  add constraint bills_split_mode_check check (split_mode in ('iguales', 'porcentajes', 'partes', 'sueldo'));
