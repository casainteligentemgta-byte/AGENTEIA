-- Categoría de cada repuesto del catálogo del taller (pantalla «Repuestos» JAC).
-- PENDIENTE DE APLICAR: la base jac-taller está en pausa. El código consulta la
-- columna con respaldo y funciona igual mientras no exista.

alter table public.repuestos
  add column if not exists categoria text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'repuestos_categoria_check'
  ) then
    alter table public.repuestos
      add constraint repuestos_categoria_check
      check (
        categoria is null or categoria in (
          'aceite', 'filtros', 'frenos', 'bateria', 'fluidos', 'neumaticos', 'electrico', 'general'
        )
      );
  end if;
end $$;

create index if not exists idx_repuestos_taller_categoria on public.repuestos (taller_id, categoria);

comment on column public.repuestos.categoria is 'Categoría del repuesto para agrupar y filtrar el catálogo';
