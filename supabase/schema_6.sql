--DÍA DE PAGO DE LAS CUENTAS FIJAS

alter table bills
  add column due_day smallint check (due_day between 1 and 31);

update bills set due_day = extract(day from due_date);

alter table bills
  alter column due_day set not null;
