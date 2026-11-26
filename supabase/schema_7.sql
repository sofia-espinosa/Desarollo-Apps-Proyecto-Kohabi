--CATEGORÍAS DE GASTOS

alter table expenses drop constraint expenses_category_check;
alter table expenses
  add constraint expenses_category_check check (category in (
    'arriendo_servicios', 'supermercado', 'comida', 'transporte', 'suscripciones',
    'ropa', 'cuidado_personal', 'salud', 'mascota', 'ocio',
    'educacion', 'hogar', 'regalos', 'viajes', 'otros'
  ));
