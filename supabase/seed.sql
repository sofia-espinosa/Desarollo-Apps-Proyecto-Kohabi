do $$
declare
  correo_sofia text := 'sofia@kohabi.cl';
  correo_gustavo text := 'gustavo@kohabi.cl';
  correo_pepito text := 'pepito@kohabi.cl';

  sofia uuid;
  gustavo uuid;
  pepito uuid;
  casa uuid;

  mes date := date_trunc('month', current_date)::date;
  mes_anterior date := (date_trunc('month', current_date) - interval '1 month')::date;
  inicio date := (date_trunc('month', current_date) - interval '2 months')::date;
  hoy int := extract(day from current_date);
  ultimo int := extract(day from date_trunc('month', current_date) + interval '1 month - 1 day');

  dia_arriendo int;
  dia_internet int;
  dia_luz int;
  dia_agua int;

  gasto_arriendo uuid;
  gasto_arriendo_anterior uuid;
  gasto_luz_anterior uuid;
  gasto_agua_anterior uuid;
  cuenta_arriendo uuid;
  cuenta_luz uuid;
  cuenta_internet uuid;
  cuenta_agua uuid;
  todos jsonb;
begin
  select id into sofia from auth.users where email = correo_sofia;
  select id into gustavo from auth.users where email = correo_gustavo;
  select id into pepito from auth.users where email = correo_pepito;

  if sofia is null or gustavo is null or pepito is null then
    raise exception 'Faltan usuarios.';
  end if;

  dia_arriendo := greatest(hoy - 5, 1);
  dia_internet := greatest(hoy - 2, 1);
  dia_luz := least(hoy + 8, ultimo);
  dia_agua := least(hoy + 3, ultimo);
  todos := jsonb_build_object(sofia::text, '1', gustavo::text, '1', pepito::text, '1');

  --Borrar datos anteriores
  delete from households where created_by = sofia;
  delete from expenses where paid_by = sofia and type = 'personal';

  --Perfiles y hogar
  update profiles set name = 'Sofía', color = '#1F8A70', monthly_budget = 500000 where id = sofia;
  update profiles set name = 'Gustavo', color = '#F4A261', monthly_budget = 400000 where id = gustavo;
  update profiles set name = 'Pepito', color = '#5B8DEF', monthly_budget = 300000 where id = pepito;

  insert into households (name, created_by, currency) values ('Casa', sofia, 'CLP') returning id into casa;
  insert into household_members (household_id, user_id, role) values
    (casa, sofia, 'admin'),
    (casa, gustavo, 'member'),
    (casa, pepito, 'member');

  --Gastos comunes
  insert into expenses (household_id, paid_by, description, category, amount, type, date)
  values (casa, sofia, 'Arriendo', 'arriendo_servicios', 420000, 'common', mes + dia_arriendo - 1 + interval '10 hours')
  returning id into gasto_arriendo;

  insert into expenses (household_id, paid_by, description, category, amount, type, date) values
    (casa, sofia, 'Supermercado Lider', 'supermercado', 96600, 'common', now() - interval '6 days'),
    (casa, sofia, 'Feria', 'supermercado', 18300, 'common', now() - interval '4 days'),
    (casa, gustavo, 'Comida de Toby', 'mascota', 27990, 'common', now() - interval '9 days'),
    (casa, pepito, 'Ampolletas y pilas', 'hogar', 12490, 'common', now() - interval '3 days'),
    (casa, pepito, 'Netflix', 'suscripciones', 9990, 'common', now() - interval '12 days'),
    (casa, gustavo, 'Pizza del viernes', 'comida', 21600, 'common', now() - interval '2 days'),
    (casa, gustavo, 'Supermercado', 'supermercado', 32460, 'common', now() - interval '2 hours');

  --Gastos comunes del mes anterior
  insert into expenses (household_id, paid_by, description, category, amount, type, date)
  values (casa, sofia, 'Arriendo', 'arriendo_servicios', 420000, 'common', mes_anterior + dia_arriendo - 1 + interval '10 hours')
  returning id into gasto_arriendo_anterior;

  insert into expenses (household_id, paid_by, description, category, amount, type, date)
  values (casa, gustavo, 'Luz', 'arriendo_servicios', 23450, 'common', mes_anterior + least(dia_luz, 28) - 1 + interval '18 hours')
  returning id into gasto_luz_anterior;

  insert into expenses (household_id, paid_by, description, category, amount, type, date)
  values (casa, sofia, 'Agua', 'arriendo_servicios', 15600, 'common', mes_anterior + least(dia_agua, 28) - 1 + interval '12 hours')
  returning id into gasto_agua_anterior;

  insert into expenses (household_id, paid_by, description, category, amount, type, date) values
    (casa, gustavo, 'Supermercado', 'supermercado', 120000, 'common', mes_anterior + interval '17 days'),
    (casa, pepito, 'Netflix', 'suscripciones', 9990, 'common', mes_anterior + interval '12 days');

  insert into expense_splits (expense_id, user_id, amount)
  select e.id, m.user_id, e.amount / 3 + case when m.user_id = e.paid_by then e.amount % 3 else 0 end
  from expenses e
  join household_members m on m.household_id = e.household_id
  where e.household_id = casa and e.type = 'common';

  --Gastos personales
  insert into expenses (paid_by, description, category, amount, type, date) values
    (sofia, 'Uber', 'transporte', 6500, 'personal', now() - interval '26 hours'),
    (sofia, 'Almuerzo', 'comida', 8900, 'personal', now() - interval '35 hours'),
    (sofia, 'Cine', 'ocio', 11800, 'personal', now() - interval '3 days'),
    (sofia, 'Farmacia', 'salud', 12400, 'personal', now() - interval '5 days'),
    (sofia, 'Carga tarjeta bip!', 'transporte', 20000, 'personal', now() - interval '7 days'),
    (sofia, 'Cena con amigas', 'comida', 45100, 'personal', now() - interval '8 days'),
    (sofia, 'Peluquería', 'cuidado_personal', 15000, 'personal', now() - interval '9 days'),
    (sofia, 'Spotify', 'suscripciones', 6390, 'personal', now() - interval '10 days'),
    (sofia, 'Polerón', 'ropa', 24990, 'personal', now() - interval '11 days'),

  --Gastos personales del mes anterior
    (sofia, 'Curso de inglés', 'educacion', 60000, 'personal', mes_anterior + interval '2 days'),
    (sofia, 'Zapatillas', 'ropa', 59990, 'personal', mes_anterior + interval '6 days'),
    (sofia, 'Spotify', 'suscripciones', 6390, 'personal', mes_anterior + interval '10 days'),
    (sofia, 'Regalo cumpleaños mamá', 'regalos', 35000, 'personal', mes_anterior + interval '14 days'),
    (sofia, 'Pasajes a Valparaíso', 'viajes', 18400, 'personal', mes_anterior + interval '19 days'),
    (sofia, 'Comida fuera', 'comida', 52000, 'personal', mes_anterior + interval '22 days'),
    (sofia, 'Transporte', 'transporte', 40000, 'personal', mes_anterior + interval '25 days');

  --Pagos entre miembros
  insert into payments (household_id, from_user, to_user, amount, date) values
    (casa, gustavo, sofia, 140000, mes_anterior + dia_arriendo + interval '20 hours'),
    (casa, pepito, sofia, 140000, mes_anterior + dia_arriendo + 1 + interval '9 hours'),
    (casa, sofia, gustavo, 40000, mes_anterior + interval '20 days'),
    (casa, pepito, gustavo, 40000, mes_anterior + interval '21 days'),
    (casa, gustavo, sofia, 140000, mes + dia_arriendo - 1 + interval '21 hours');

  --Cuentas fijas
  insert into bills (household_id, name, icon, amount, due_date, due_day, split_mode, split_values)
  values (casa, 'Arriendo', 'home-outline', 420000, inicio + least(dia_arriendo, 28) - 1, dia_arriendo, 'iguales', todos)
  returning id into cuenta_arriendo;

  insert into bills (household_id, name, icon, amount, due_date, due_day, split_mode, split_values)
  values (casa, 'Luz', 'flash-outline', 24890, inicio + least(dia_luz, 28) - 1, dia_luz, 'iguales', todos)
  returning id into cuenta_luz;

  insert into bills (household_id, name, icon, amount, due_date, due_day, split_mode, split_values)
  values (casa, 'Internet', 'wifi-outline', 19990, inicio + least(dia_internet, 28) - 1, dia_internet, null, '{}')
  returning id into cuenta_internet;

  insert into bills (household_id, name, icon, amount, due_date, due_day, split_mode, split_values)
  values (casa, 'Agua', 'water-outline', 16200, inicio + least(dia_agua, 28) - 1, dia_agua, 'iguales', todos)
  returning id into cuenta_agua;

  insert into bill_payments (bill_id, period, paid_by, amount, expense_id) values
    (cuenta_arriendo, mes, sofia, 420000, gasto_arriendo),
    (cuenta_arriendo, mes_anterior, sofia, 420000, gasto_arriendo_anterior),
    (cuenta_luz, mes_anterior, gustavo, 23450, gasto_luz_anterior),
    (cuenta_internet, mes_anterior, pepito, 19990, null),
    (cuenta_agua, mes_anterior, sofia, 15600, gasto_agua_anterior);

  --Despensa
  insert into pantry_items (household_id, added_by, name, quantity, unit, location, expires_at, type) values
    (casa, sofia, 'Pan', 0.5, 'kg', 'alacena', current_date + 1, 'common'),
    (casa, sofia, 'Leche', 1, 'lt', 'refrigerador', current_date + 2, 'common'),
    (casa, gustavo, 'Palta', 3, 'un', 'refrigerador', current_date + 4, 'common'),
    (casa, pepito, 'Tomates', 1, 'kg', 'refrigerador', current_date + 5, 'common'),
    (casa, sofia, 'Yogur', 4, 'un', 'refrigerador', current_date + 6, 'common'),
    (casa, gustavo, 'Huevos', 12, 'un', 'refrigerador', current_date + 20, 'common'),
    (casa, gustavo, 'Pechuga de pollo', 1, 'kg', 'congelador', current_date + 60, 'common'),
    (casa, sofia, 'Helado', 1, 'lt', 'congelador', current_date + 90, 'common'),
    (casa, sofia, 'Arroz', 1, 'kg', 'alacena', current_date + 150, 'common'),
    (casa, gustavo, 'Comida de Toby', 3, 'kg', 'alacena', current_date + 120, 'common'),
    (casa, pepito, 'Detergente', 3, 'lt', 'aseo', null, 'common'),
    (casa, pepito, 'Lavalozas', 0.5, 'lt', 'aseo', null, 'common'),
    (casa, sofia, 'Shampoo', 1, 'un', 'aseo', null, 'personal');

  --Lista de compras
  insert into shopping_items (household_id, added_by, name, done) values
    (casa, sofia, 'Papel higiénico', true),
    (casa, gustavo, 'Café', true),
    (casa, pepito, 'Plátanos', true),
    (casa, sofia, 'Queso', false),
    (casa, gustavo, 'Aceite', false);

  --Sueldos
  insert into incomes (user_id, amount) values
    (sofia, 1200000),
    (gustavo, 900000),
    (pepito, 600000)
  on conflict (user_id) do update set amount = excluded.amount, updated_at = now();
end $$;
