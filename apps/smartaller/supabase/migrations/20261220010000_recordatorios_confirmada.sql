-- Permite registrar la confirmación manual de una cita en la agenda del taller
alter table public.recordatorios
  add column if not exists confirmado_at timestamptz;

comment on column public.recordatorios.confirmado_at is
  'Fecha y hora en que el taller confirmó la cita en la agenda (sin alterar el estado pendiente).';
