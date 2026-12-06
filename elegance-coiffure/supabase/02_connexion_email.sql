-- =====================================================================
--  Elegance Coiffure — connexion gérant par e-mail + mot de passe
--  (remplace l'ancien « code d'accès »). À exécuter après schema.sql.
--
--  - mots de passe hachés en bcrypt, jamais stockés en clair ;
--  - sessions : jeton aléatoire de 256 bits, seule son empreinte SHA-256 est stockée ;
--  - « mot de passe oublié » : lien à usage unique valable 1 heure, envoyé par
--    la fonction Edge ec-forgot-password (seule autorisée à créer ces liens) ;
--  - 8 mots de passe faux en 15 min sur une adresse => blocage 15 min.
-- =====================================================================

-- l'ancien système par code disparaît
drop function if exists public.ec_admin_list(text);
drop function if exists public.ec_admin_add(text, jsonb);
drop function if exists public.ec_admin_set_status(text, uuid, text);
drop function if exists public.ec_admin_delete(text, uuid);
drop function if exists public.ec_admin_change_code(text, text);
drop function if exists ec_private.check_admin(text);
alter table ec_private.settings drop column if exists admin_hash;
alter table ec_private.settings add column if not exists admin_url text;
alter table ec_private.attempts add column if not exists email text;

create table if not exists ec_private.admins (
  id uuid primary key default gen_random_uuid(),
  email text unique not null check (email = lower(email)),
  pass_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists ec_private.sessions (
  token_hash text primary key,
  admin_id uuid not null references ec_private.admins(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists ec_sessions_admin_idx on ec_private.sessions (admin_id);
create table if not exists ec_private.resets (
  token_hash text primary key,
  admin_id uuid not null references ec_private.admins(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists ec_resets_admin_idx on ec_private.resets (admin_id);
alter table ec_private.admins enable row level security;
alter table ec_private.sessions enable row level security;
alter table ec_private.resets enable row level security;

-- ---------- helpers ----------
create or replace function ec_private.sha(p text) returns text
language sql immutable set search_path = '' as $$
  select encode(extensions.digest(coalesce(p, ''), 'sha256'), 'hex')
$$;

create or replace function ec_private.new_token() returns text
language sql volatile set search_path = '' as $$
  select encode(extensions.gen_random_bytes(32), 'hex')
$$;

create or replace function ec_private.session_admin(p_token text) returns uuid
language sql stable security definer set search_path = '' as $$
  select s.admin_id from ec_private.sessions s
  where s.token_hash = ec_private.sha(p_token) and s.expires_at > now()
$$;

create or replace function ec_private.open_session(p_admin uuid, p_remember boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare tok text := ec_private.new_token();
begin
  insert into ec_private.sessions (token_hash, admin_id, expires_at)
  values (ec_private.sha(tok), p_admin, now() + case when coalesce(p_remember, true) then interval '60 days' else interval '12 hours' end);
  delete from ec_private.sessions where expires_at < now();
  return tok;
end $$;

-- ---------- connexion ----------
create or replace function public.ec_admin_login(p_email text, p_password text, p_remember boolean default true, p_url text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e text := lower(trim(coalesce(p_email, ''))); a ec_private.admins;
begin
  if (select count(*) from ec_private.attempts where not ok and email = e and at > now() - interval '15 minutes') >= 8
     or (select count(*) from ec_private.attempts where not ok and at > now() - interval '15 minutes') >= 60 then
    return jsonb_build_object('ok', false, 'error', 'locked');
  end if;
  select * into a from ec_private.admins where email = e;
  if a.id is null or a.pass_hash is distinct from extensions.crypt(coalesce(p_password, ''), a.pass_hash) then
    insert into ec_private.attempts (ok, email) values (false, left(e, 120));
    delete from ec_private.attempts where at < now() - interval '1 day';
    return jsonb_build_object('ok', false, 'error', 'bad_login');
  end if;
  -- adresse de l'espace gérant, utilisée dans les liens « mot de passe oublié »
  if p_url ~ '^https?://[^[:space:]<>"''`]+$' and length(p_url) <= 300 then
    update ec_private.settings set admin_url = p_url where id = 1;
  end if;
  return jsonb_build_object('ok', true, 'token', ec_private.open_session(a.id, p_remember), 'email', a.email);
end $$;

create or replace function public.ec_admin_logout(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  delete from ec_private.sessions where token_hash = ec_private.sha(p_token);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.ec_admin_change_password(p_token text, p_old text, p_new text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aid uuid := ec_private.session_admin(p_token); a ec_private.admins;
begin
  if aid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into a from ec_private.admins where id = aid;
  if a.pass_hash is distinct from extensions.crypt(coalesce(p_old, ''), a.pass_hash) then return jsonb_build_object('ok', false, 'error', 'bad_password'); end if;
  if length(coalesce(p_new, '')) < 8 then return jsonb_build_object('ok', false, 'error', 'short'); end if;
  update ec_private.admins set pass_hash = extensions.crypt(p_new, extensions.gen_salt('bf', 10)), updated_at = now() where id = aid;
  delete from ec_private.sessions where admin_id = aid and token_hash <> ec_private.sha(p_token);  -- déconnecte les autres appareils
  return jsonb_build_object('ok', true);
end $$;

-- ---------- mot de passe oublié ----------
-- appelée UNIQUEMENT par la fonction Edge (rôle serveur) : jamais exposée au navigateur
create or replace function public.ec_request_reset(p_email text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e text := lower(trim(coalesce(p_email, ''))); a ec_private.admins; u text; tok text;
begin
  select * into a from ec_private.admins where email = e;
  if a.id is null then return jsonb_build_object('ok', true, 'send', false); end if;
  if (select count(*) from ec_private.resets where admin_id = a.id and created_at > now() - interval '1 hour') >= 3 then
    return jsonb_build_object('ok', true, 'send', false, 'reason', 'rate');
  end if;
  select admin_url into u from ec_private.settings where id = 1;
  if u is null then return jsonb_build_object('ok', true, 'send', false, 'reason', 'no_url'); end if;
  tok := ec_private.new_token();
  insert into ec_private.resets (token_hash, admin_id, expires_at) values (ec_private.sha(tok), a.id, now() + interval '1 hour');
  delete from ec_private.resets where expires_at < now() - interval '1 day';
  return jsonb_build_object('ok', true, 'send', true, 'email', a.email,
    'link', u || case when position('?' in u) > 0 then '&' else '?' end || 'reset=' || tok);
end $$;

create or replace function public.ec_check_reset(p_reset text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r ec_private.resets;
begin
  select * into r from ec_private.resets where token_hash = ec_private.sha(p_reset);
  if r.token_hash is null or r.used_at is not null or r.expires_at < now() then return jsonb_build_object('ok', false, 'error', 'invalid_link'); end if;
  return jsonb_build_object('ok', true, 'email', (select email from ec_private.admins where id = r.admin_id));
end $$;

create or replace function public.ec_admin_reset_password(p_reset text, p_new text, p_remember boolean default true) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r ec_private.resets;
begin
  select * into r from ec_private.resets where token_hash = ec_private.sha(p_reset);
  if r.token_hash is null or r.used_at is not null or r.expires_at < now() then return jsonb_build_object('ok', false, 'error', 'invalid_link'); end if;
  if length(coalesce(p_new, '')) < 8 then return jsonb_build_object('ok', false, 'error', 'short'); end if;
  update ec_private.admins set pass_hash = extensions.crypt(p_new, extensions.gen_salt('bf', 10)), updated_at = now() where id = r.admin_id;
  update ec_private.resets set used_at = now() where admin_id = r.admin_id and used_at is null;   -- tous les liens envoyés deviennent inutilisables
  delete from ec_private.sessions where admin_id = r.admin_id;                                   -- déconnecte tous les appareils
  delete from ec_private.attempts where email = (select email from ec_private.admins where id = r.admin_id);
  return jsonb_build_object('ok', true, 'token', ec_private.open_session(r.admin_id, p_remember),
    'email', (select email from ec_private.admins where id = r.admin_id));
end $$;

-- ---------- réservations (gérant connecté) ----------
create or replace function public.ec_admin_list(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aid uuid := ec_private.session_admin(p_token);
begin
  if aid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  return jsonb_build_object('ok', true,
    'email', (select email from ec_private.admins where id = aid),
    'channel', (select channel from ec_private.settings where id = 1),
    'items', coalesce((select jsonb_agg(ec_private.row_json(r) order by r.created_at desc)
                       from (select * from public.ec_reservations order by created_at desc limit 1000) r), '[]'::jsonb));
end $$;

create or replace function public.ec_admin_add(p_token text, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare ph text := ec_private.norm_phone(p->>'telephone'); d date; r public.ec_reservations;
begin
  if ec_private.session_admin(p_token) is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if not ec_private.valid_phone(ph) then return jsonb_build_object('ok', false, 'error', 'phone'); end if;
  begin d := nullif(p->>'date', '')::date; exception when others then return jsonb_build_object('ok', false, 'error', 'date'); end;
  if coalesce(p->>'heure', '') <> '' and p->>'heure' !~ '^[0-2][0-9]:[0-5][0-9]$' then return jsonb_build_object('ok', false, 'error', 'time'); end if;
  insert into public.ec_reservations (ref, status, source, services, service_ids, date, heure, duree, prix, nom, telephone, message, premiere_visite)
  values (
    ec_private.new_ref(), case when p->>'status' in ('new','ok','ko') then p->>'status' else 'ok' end, 'admin',
    array(select left(x, 80) from jsonb_array_elements_text(coalesce(p->'services', '[]'::jsonb)) x),
    array(select left(x, 40) from jsonb_array_elements_text(coalesce(p->'serviceIds', '[]'::jsonb)) x),
    d, nullif(p->>'heure', ''), least(greatest(coalesce((p->>'duree')::int, 0), 0), 1440), least(greatest(coalesce((p->>'prix')::int, 0), 0), 100000),
    nullif(left(trim(coalesce(p->>'nom', '')), 80), ''), ph, nullif(left(trim(coalesce(p->>'message', '')), 600), ''),
    coalesce((p->>'premiere_visite')::boolean, false)
  ) returning * into r;
  return jsonb_build_object('ok', true, 'item', ec_private.row_json(r));
end $$;

create or replace function public.ec_admin_set_status(p_token text, p_id uuid, p_status text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.ec_reservations;
begin
  if ec_private.session_admin(p_token) is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if p_status not in ('new','ok','ko') then return jsonb_build_object('ok', false, 'error', 'status'); end if;
  update public.ec_reservations set status = p_status, updated_at = now() where id = p_id returning * into r;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  return jsonb_build_object('ok', true, 'item', ec_private.row_json(r));
end $$;

create or replace function public.ec_admin_delete(p_token text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if ec_private.session_admin(p_token) is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  delete from public.ec_reservations where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- droits ----------
revoke all on all functions in schema ec_private from public, anon, authenticated;
revoke all on function public.ec_admin_login(text, text, boolean, text), public.ec_admin_logout(text), public.ec_admin_change_password(text, text, text),
  public.ec_check_reset(text), public.ec_admin_reset_password(text, text, boolean), public.ec_admin_list(text), public.ec_admin_add(text, jsonb),
  public.ec_admin_set_status(text, uuid, text), public.ec_admin_delete(text, uuid), public.ec_request_reset(text) from public, anon, authenticated;
grant execute on function public.ec_admin_login(text, text, boolean, text), public.ec_admin_logout(text), public.ec_admin_change_password(text, text, text),
  public.ec_check_reset(text), public.ec_admin_reset_password(text, text, boolean), public.ec_admin_list(text), public.ec_admin_add(text, jsonb),
  public.ec_admin_set_status(text, uuid, text), public.ec_admin_delete(text, uuid) to anon, authenticated;
grant execute on function public.ec_request_reset(text) to service_role;
