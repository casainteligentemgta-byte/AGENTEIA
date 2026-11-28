-- Avisos al administrador (master): nuevos registros y reportes de pago.
-- Telegram lo envía la app; aquí queda el aviso in-app y la función que lo crea.

alter table public.notificaciones_usuario
  add column if not exists enlace text;

comment on column public.notificaciones_usuario.enlace is
  'Ruta interna opcional (p. ej. /portales/master/pagos) para abrir desde el aviso.';

-- Crea un aviso in-app a cada master (ver_todo) por un registro nuevo.
-- Solo registros recientes (<20 min), sin cuentas demo, sin duplicar por correo.
-- Nunca lanza: devuelve el motivo si no crea nada.
create or replace function public.avisar_registro_nuevo(p_email text, p_origen text)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_user auth.users%rowtype;
  v_label text;
  v_master uuid;
  v_n integer := 0;
begin
  if v_email = '' then
    return jsonb_build_object('nuevo', false, 'motivo', 'email_vacio');
  end if;

  perform pg_advisory_xact_lock(hashtext('avisar_registro_nuevo:' || v_email));

  select * into v_user from auth.users where lower(email) = v_email limit 1;
  if not found then
    return jsonb_build_object('nuevo', false, 'motivo', 'sin_usuario');
  end if;
  if v_user.created_at < now() - interval '20 minutes' then
    return jsonb_build_object('nuevo', false, 'motivo', 'no_reciente');
  end if;
  if v_email like '%+demo%'
     or coalesce(v_user.raw_user_meta_data ->> 'demo', '') = 'true'
     or exists (
       select 1 from public.talleres t
       where t.owner_user_id = v_user.id and t.nombre ilike '%(DEMO)%'
     ) then
    return jsonb_build_object('nuevo', false, 'motivo', 'demo');
  end if;
  if exists (
    select 1 from public.notificaciones_usuario n
    where n.tipo = 'registro_nuevo'
      and lower(split_part(n.cuerpo, ' · ', 1)) = v_email
  ) then
    return jsonb_build_object('nuevo', false, 'motivo', 'duplicado');
  end if;

  v_label := case coalesce(p_origen, '')
    when 'smarttaller_taller' then 'SmartTaller · taller'
    when 'smarttaller_dueno' then 'SmartTaller · dueño de vehículo'
    when 'smartimport' then 'SmartImport'
    when 'jac' then 'JAC'
    when 'google' then 'Registro con Google'
    else 'Registro'
  end;

  for v_master in
    select pa.user_id
    from public.portal_accesos pa
    where 'master' = any (pa.roles)
      and pa.ver_todo
      and pa.aislado_at is null
  loop
    insert into public.notificaciones_usuario (user_id, tipo, titulo, cuerpo, enlace)
    values (
      v_master,
      'registro_nuevo',
      'Nuevo registro',
      v_email || ' · ' || v_label,
      '/portales/master'
    );
    v_n := v_n + 1;
  end loop;

  return jsonb_build_object('nuevo', true, 'masters', v_n, 'etiqueta', v_label);
exception when others then
  return jsonb_build_object('nuevo', false, 'motivo', 'error');
end;
$$;

revoke all on function public.avisar_registro_nuevo(text, text) from public, anon, authenticated;
grant execute on function public.avisar_registro_nuevo(text, text) to service_role;
