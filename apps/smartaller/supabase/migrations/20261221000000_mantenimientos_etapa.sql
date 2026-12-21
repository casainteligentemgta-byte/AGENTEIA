-- Etapa operativa del servicio de mantenimiento en el taller.
-- Valores permitidos: 'recibido', 'en_servicio', 'listo_entrega', 'entregado'.
-- Nullable para mantener compatibilidad con registros existentes.

alter table public.mantenimientos
  add column if not exists etapa text;

alter table public.mantenimientos
  drop constraint if exists mantenimientos_etapa_check;

alter table public.mantenimientos
  add constraint mantenimientos_etapa_check
  check (
    etapa is null
    or etapa in ('recibido', 'en_servicio', 'listo_entrega', 'entregado')
  );

create index if not exists idx_mantenimientos_taller_etapa
  on public.mantenimientos (taller_id, etapa)
  where etapa is not null;

comment on column public.mantenimientos.etapa is
  'Etapa operativa del servicio en el taller: recibido, en_servicio, listo_entrega o entregado.';
