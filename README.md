# Kohabi

Vivir juntos, sin cuentas pendientes.

Kohabi es una aplicación móvil para personas que comparten un hogar. Reúne en un solo lugar los gastos comunes y personales, las cuentas fijas, los saldos entre integrantes, la despensa y la lista de compras.

Proyecto del Electivo III, Taller de Aplicaciones Móviles. Ingeniería Civil Informática, Universidad Católica del Maule.

**Equipo:** Sofía Espinosa Solís y Gustavo Espinoza Fuentes.

## Funcionalidades

**Cuentas y hogar**
- Registro e inicio de sesión con correo o con Google, y recuperación de contraseña con un código enviado al correo.
- Crear un hogar o unirse a uno con un código de 6 caracteres.
- Roles de administrador y miembro: el administrador puede quitar integrantes, traspasar su rol y cambiar la moneda del hogar.
- Perfil con nombre, presupuesto mensual, sueldo (privado) y apariencia clara u oscura.

**Gastos**
- Gastos comunes y personales en 15 categorías, con la fecha en que se hicieron.
- Cinco formas de dividir un gasto común: en partes iguales, por porcentajes, por montos exactos, por partes o según el sueldo de cada integrante.
- Saldos que muestran quién le debe a quién, y registro de pagos o aportes entre integrantes.
- Mis gastos: lo gastado en el mes frente al presupuesto, un gráfico por categoría y la comparación con el mes anterior.

**Cuentas fijas**
- Cuentas que se repiten cada mes según el día de pago y que se pueden dividir entre los integrantes.
- Estado de cada mes (pagada, pendiente o vencida) e historial de pagos.

**Despensa y compras**
- Despensa con cantidad (unidades, litros o kilos), ubicación y fecha de vencimiento. Se puede filtrar y ordenar.
- Lista de compras compartida. Al terminar la compra, lo comprado pasa directo a la despensa.

**Otras funciones**
- Recordatorios de productos por vencer y de cuentas por pagar.
- Los últimos datos se pueden ver sin conexión.
- Deslizar hacia abajo para recargar.

## Tecnologías

- [Expo](https://expo.dev) SDK 58, React Native y TypeScript
- Expo Router para la navegación
- [Supabase](https://supabase.com) para la autenticación y la base de datos Postgres, con seguridad a nivel de fila (RLS)
- AsyncStorage para la sesión, los datos sin conexión y la preferencia de tema
- expo-notifications para los recordatorios locales

## Cómo ejecutarlo

1. Instalar las dependencias:

   ```bash
   npm install
   ```

2. Iniciar la app y abrirla con Expo Go:

   ```bash
   npx expo start
   ```

## Base de datos

Los archivos de `supabase/` se ejecutan una vez, en este orden, en el SQL Editor de Supabase:

1. `schema.sql`: tablas, perfil automático y permisos (RLS).
2. `schema_2.sql`: código de invitación, lista de compras y permisos de pagos.
3. `schema_3.sql`: cuentas fijas mensuales y su historial de pagos.
4. `schema_4.sql`: permisos del administrador, moneda del hogar y sueldos.
5. `schema_5.sql`: cantidad y unidad en la despensa.
6. `schema_6.sql`: día de pago de las cuentas fijas.
7. `schema_7.sql`: categorías de gastos.
8. `seed.sql` (opcional): datos de ejemplo. Antes de ejecutarlo hay que crear 3 usuarios en Authentication > Users y poner sus correos al inicio del archivo.

## Estructura

```
src/
  app/          pantallas (Expo Router)
  components/   componentes reutilizables
  constants/    colores, temas y estilos compartidos
  lib/          Supabase, tema, caché, recordatorios
  services/     acceso a datos
  types/        tipos de TypeScript
  utils/        cálculos, división de gastos y formatos
supabase/       esquemas SQL y datos de ejemplo
```
