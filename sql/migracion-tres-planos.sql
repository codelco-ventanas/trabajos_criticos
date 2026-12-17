-- ============================================================
--  Migración · Tres planos (sector izquierdo, centro, derecho)
--
--  Hasta ahora todos los puntos se marcaban sobre una sola
--  fotografía. Esta migración agrega la columna que dice en cuál de
--  los tres planos está marcado cada trabajo.
--
--  Cómo ejecutarla:
--    Supabase → SQL Editor → New query → pegar todo → Run.
--
--  Si aparece el aviso "This query has multiple potential issues"
--  con las opciones «Run without RLS» y «Run and enable RLS»,
--  elige SIEMPRE «Run without RLS»: las políticas de la tabla ya
--  están puestas y no hay que volver a tocarlas.
--
--  Se puede ejecutar más de una vez sin riesgo.
-- ============================================================

-- ------------------------------------------------------------
--  1. La columna
--
--     Todos los registros que existen hoy fueron marcados sobre la
--     fotografía central, así que ese es el valor por omisión y con
--     él quedan los que ya están guardados. No se pierde ni se
--     mueve ningún punto.
-- ------------------------------------------------------------
alter table public.trabajos
  add column if not exists mapa text not null default 'centro';

-- ------------------------------------------------------------
--  2. Sólo se admiten los tres planos conocidos
--
--     Sin esto, un error de escritura en el código dejaría puntos
--     en un plano inexistente, es decir, puntos invisibles. En una
--     emergencia un punto que no se ve es un punto que no existe.
-- ------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'trabajos_mapa_valido'
  ) then
    alter table public.trabajos
      add constraint trabajos_mapa_valido
      check (mapa in ('izquierda', 'centro', 'derecha'));
  end if;
end $$;

-- Por si quedara algún registro con la columna vacía
update public.trabajos set mapa = 'centro' where mapa is null or mapa = '';

-- ------------------------------------------------------------
--  3. Índice
--
--     El mapa pide los puntos de un solo plano cada vez.
-- ------------------------------------------------------------
create index if not exists trabajos_mapa_idx on public.trabajos (mapa);

-- ------------------------------------------------------------
--  4. La vista del historial
--
--     La vista se definió con "t.*", de modo que sus columnas
--     quedaron fijadas el día en que se creó y no incluye la nueva.
--     Postgres no permite cambiar la forma de una vista con
--     "create or replace view": hay que eliminarla y crearla de
--     nuevo. Es de sólo lectura, así que borrarla no pierde datos.
-- ------------------------------------------------------------
drop view if exists public.trabajos_estado;

create view public.trabajos_estado as
select
  t.*,
  case
    when t.cerrado          then 'FINALIZADO'
    when now() <  t.inicio  then 'PROGRAMADO'
    when now() >= t.termino then 'FINALIZADO'
    else 'ACTIVO'
  end as estado
from public.trabajos t;

grant select on public.trabajos_estado to anon, authenticated;

-- ------------------------------------------------------------
--  5. Comprobación
--
--     Debe devolver una fila por plano. Si todo salió bien, hoy
--     verás una sola fila: 'centro', con el total de registros.
-- ------------------------------------------------------------
select mapa, count(*) as registros
from public.trabajos
group by mapa
order by mapa;

-- ============================================================
--  Listo.
-- ============================================================
