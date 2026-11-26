--CUENTAS FIJAS MENSUALES

alter table bills
  add column split_mode text check (split_mode in ('iguales', 'porcentajes', 'partes'));
alter table bills
  add column split_values jsonb not null default '{}';

create table bill_payments (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references bills (id) on delete cascade,
  period date not null,
  paid_by uuid not null references profiles (id),
  amount integer not null check (amount > 0),
  expense_id uuid references expenses (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (bill_id, period)
);

insert into bill_payments (bill_id, period, paid_by, amount)
select b.id, date_trunc('month', b.due_date)::date, h.created_by, b.amount
from bills b
join households h on h.id = b.household_id
where b.paid;

alter table bills drop column paid;

--BORRAR EL GASTO AL DESMARCAR

create function borrar_gasto_de_cuenta() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.expense_id is not null and exists (select 1 from bills where id = old.bill_id) then
    delete from expenses where id = old.expense_id;
  end if;
  return old;
end;
$$;

create trigger al_borrar_pago_cuenta
  after delete on bill_payments
  for each row execute function borrar_gasto_de_cuenta();

--SEGURIDAD (RLS)

alter table bill_payments enable row level security;
grant select, insert, update, delete on bill_payments to authenticated;

create policy "pagos de cuentas del hogar" on bill_payments for all to authenticated
  using (exists (select 1 from bills b where b.id = bill_id and is_member(b.household_id)))
  with check (exists (select 1 from bills b where b.id = bill_id and is_member(b.household_id)));
