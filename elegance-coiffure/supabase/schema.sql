-- =====================================================================
--  Elegance Coiffure — base de données des réservations (Supabase)
--  Déjà installée sur le projet Supabase « ebbmsxrewrceqrvrewkd ».
--  Ce fichier sert de documentation / de sauvegarde : il permet de
--  réinstaller le système sur un autre projet Supabase (SQL Editor).
--
--  ⚠️ La partie « connexion admin par code » de ce fichier est REMPLACÉE par
--  02_connexion_email.sql (e-mail + mot de passe, sessions, mot de passe oublié) :
--  exécuter ce fichier, PUIS 02_connexion_email.sql.
--
--  Sécurité :
--   - la table n'est PAS lisible avec la clé publique (RLS + revoke) ;
--   - le site public peut uniquement CRÉER une demande (ec_create_reservation) ;
--   - toutes les fonctions admin exigent le code d'accès (haché en bcrypt) ;
--   - 10 codes faux en 15 min => verrouillage temporaire ;
--   - le canal temps réel ne transporte aucune donnée personnelle
--     (juste un « ping » : l'admin recharge alors la liste avec son code).
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

create schema if not exists ec_private;
revoke all on schema ec_private from public, anon, authenticated;

create table if not exists public.ec_reservations (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null,
  status text not null default 'new' check (status in ('new','ok','ko')),
  source text not null default 'site' check (source in ('site','admin')),
  services text[] not null default '{}',
  service_ids text[] not null default '{}',
  date date,
  heure text,
  duree int,
  prix int,
  nom text,
  telephone text not null,
  message text,
  premiere_visite boolean not null default false,
  langue text not null default 'fr',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ec_reservations_date_idx on public.ec_reservations (date, heure);
create index if not exists ec_reservations_phone_idx on public.ec_reservations (telephone, created_at);
alter table public.ec_reservations enable row level security;
revoke all on public.ec_reservations from anon, authenticated;

create table if not exists ec_private.settings (
  id int primary key default 1 check (id = 1),
  admin_hash text not null,
  channel text not null
);
create table if not exists ec_private.attempts (at timestamptz not null default now(), ok boolean not null);
alter table ec_private.settings enable row level security;
alter table ec_private.attempts enable row level security;

-- ---------- helpers ----------
create or replace function ec_private.norm_phone(p text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(coalesce(p, ''), '[^0-9+]', '', 'g')
$$;

create or replace function ec_private.valid_phone(p text) returns boolean
language sql immutable set search_path = '' as $$
  select p ~ '^(\+212|00212|0)[5-7][0-9]{8}$' or p ~ '^\+[0-9]{8,15}$'
$$;

create or replace function ec_private.check_admin(p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare fails int;
begin
  select count(*) into fails from ec_private.attempts where not ok and at > now() - interval '15 minutes';
  if fails >= 10 then return 'locked'; end if;
  if exists (select 1 from ec_private.settings s where s.admin_hash = extensions.crypt(coalesce(p_code, ''), s.admin_hash)) then
    return null;
  end if;
  insert into ec_private.attempts (ok) values (false);
  delete from ec_private.attempts where at < now() - interval '1 day';
  return 'bad_code';
end $$;

create or replace function ec_private.row_json(r public.ec_reservations) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', r.id, 'ref', r.ref, 'status', r.status, 'source', r.source, 'services', to_jsonb(r.services),
    'serviceIds', to_jsonb(r.service_ids), 'date', r.date, 'heure', r.heure, 'duree', r.duree, 'prix', r.prix, 'nom', r.nom,
    'telephone', r.telephone, 'message', r.message, 'premiere_visite', r.premiere_visite, 'langue', r.langue,
    'createdAt', r.created_at, 'updatedAt', r.updated_at)
$$;

create or replace function ec_private.new_ref() returns text
language sql volatile set search_path = '' as $$
  select 'EC-' || upper(substr(translate(encode(extensions.gen_random_bytes(6), 'base64'), '+/=01OIl', ''), 1, 5))
$$;

-- ---------- ping temps réel (aucune donnée personnelle dans le message) ----------
create or replace function ec_private.notify_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare ch text;
begin
  select channel into ch from ec_private.settings where id = 1;
  if ch is not null then
    begin
      perform realtime.send(jsonb_build_object('op', tg_op, 'ref', coalesce(new.ref, old.ref), 'source', coalesce(new.source, old.source)), 'change', ch, false);
    exception when others then null;
    end;
  end if;
  return null;
end $$;
drop trigger if exists ec_reservations_notify on public.ec_reservations;
create trigger ec_reservations_notify after insert or update or delete on public.ec_reservations
  for each row execute function ec_private.notify_change();

-- ---------- PUBLIC : créer une demande ----------
create or replace function public.ec_create_reservation(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  ph text := ec_private.norm_phone(p->>'telephone');
  d date; r public.ec_reservations;
begin
  if not ec_private.valid_phone(ph) then return jsonb_build_object('ok', false, 'error', 'phone'); end if;
  if coalesce(trim(p->>'nom'), '') = '' then return jsonb_build_object('ok', false, 'error', 'name'); end if;
  begin d := (p->>'date')::date; exception when others then return jsonb_build_object('ok', false, 'error', 'date'); end;
  if d is null or d < current_date - 1 or d > current_date + 120 then return jsonb_build_object('ok', false, 'error', 'date'); end if;
  if coalesce(p->>'heure', '') !~ '^[0-2][0-9]:[0-5][0-9]$' then return jsonb_build_object('ok', false, 'error', 'time'); end if;
  if jsonb_typeof(p->'services') is distinct from 'array' or jsonb_array_length(p->'services') = 0 or jsonb_array_length(p->'services') > 12 then
    return jsonb_build_object('ok', false, 'error', 'services');
  end if;
  if (select count(*) from public.ec_reservations where telephone = ph and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from public.ec_reservations where created_at > now() - interval '10 minutes') >= 60 then
    return jsonb_build_object('ok', false, 'error', 'rate');
  end if;
  insert into public.ec_reservations (ref, source, services, service_ids, date, heure, duree, prix, nom, telephone, message, premiere_visite, langue)
  values (
    ec_private.new_ref(), 'site',
    array(select left(x, 80) from jsonb_array_elements_text(p->'services') x),
    array(select left(x, 40) from jsonb_array_elements_text(coalesce(p->'serviceIds', '[]'::jsonb)) x),
    d, p->>'heure', least(greatest(coalesce((p->>'duree')::int, 0), 0), 1440), least(greatest(coalesce((p->>'prix')::int, 0), 0), 100000),
    left(trim(p->>'nom'), 80), ph, nullif(left(trim(coalesce(p->>'message', '')), 600), ''),
    coalesce((p->>'premiere_visite')::boolean, false), case when p->>'langue' = 'ar' then 'ar' else 'fr' end
  ) returning * into r;
  return jsonb_build_object('ok', true, 'ref', r.ref);
end $$;

-- ---------- ADMIN ----------
create or replace function public.ec_admin_list(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e text := ec_private.check_admin(p_code);
begin
  if e is not null then return jsonb_build_object('ok', false, 'error', e); end if;
  return jsonb_build_object('ok', true,
    'channel', (select channel from ec_private.settings where id = 1),
    'items', coalesce((select jsonb_agg(ec_private.row_json(r) order by r.created_at desc)
                       from (select * from public.ec_reservations order by created_at desc limit 1000) r), '[]'::jsonb));
end $$;

create or replace function public.ec_admin_add(p_code text, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e text := ec_private.check_admin(p_code); ph text := ec_private.norm_phone(p->>'telephone'); d date; r public.ec_reservations;
begin
  if e is not null then return jsonb_build_object('ok', false, 'error', e); end if;
  if not ec_private.valid_phone(ph) then return jsonb_build_object('ok', false, 'error', 'phone'); end if;
  begin d := nullif(p->>'date', '')::date; exception when others then return jsonb_build_object('ok', false, 'error', 'date'); end;
  insert into public.ec_reservations (ref, status, source, services, service_ids, date, heure, duree, prix, nom, telephone, message, premiere_visite)
  values (
    ec_private.new_ref(), case when p->>'status' in ('new','ok','ko') then p->>'status' else 'ok' end, 'admin',
    array(select left(x, 80) from jsonb_array_elements_text(coalesce(p->'services', '[]'::jsonb)) x),
    array(select left(x, 40) from jsonb_array_elements_text(coalesce(p->'serviceIds', '[]'::jsonb)) x),
    d, nullif(p->>'heure', ''), coalesce((p->>'duree')::int, 0), coalesce((p->>'prix')::int, 0),
    nullif(left(trim(coalesce(p->>'nom', '')), 80), ''), ph, nullif(left(trim(coalesce(p->>'message', '')), 600), ''),
    coalesce((p->>'premiere_visite')::boolean, false)
  ) returning * into r;
  return jsonb_build_object('ok', true, 'item', ec_private.row_json(r));
end $$;

create or replace function public.ec_admin_set_status(p_code text, p_id uuid, p_status text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e text := ec_private.check_admin(p_code);
begin
  if e is not null then return jsonb_build_object('ok', false, 'error', e); end if;
  if p_status not in ('new','ok','ko') then return jsonb_build_object('ok', false, 'error', 'status'); end if;
  update public.ec_reservations set status = p_status, updated_at = now() where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.ec_admin_delete(p_code text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e text := ec_private.check_admin(p_code);
begin
  if e is not null then return jsonb_build_object('ok', false, 'error', e); end if;
  delete from public.ec_reservations where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.ec_admin_change_code(p_code text, p_new text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e text := ec_private.check_admin(p_code);
begin
  if e is not null then return jsonb_build_object('ok', false, 'error', e); end if;
  if length(coalesce(p_new, '')) < 8 then return jsonb_build_object('ok', false, 'error', 'short'); end if;
  update ec_private.settings set admin_hash = extensions.crypt(p_new, extensions.gen_salt('bf', 8)) where id = 1;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- droits ----------
revoke all on function public.ec_create_reservation(jsonb), public.ec_admin_list(text), public.ec_admin_add(text, jsonb),
  public.ec_admin_set_status(text, uuid, text), public.ec_admin_delete(text, uuid), public.ec_admin_change_code(text, text) from public;
grant execute on function public.ec_create_reservation(jsonb), public.ec_admin_list(text), public.ec_admin_add(text, jsonb),
  public.ec_admin_set_status(text, uuid, text), public.ec_admin_delete(text, uuid), public.ec_admin_change_code(text, text) to anon, authenticated;
revoke all on all functions in schema ec_private from public, anon, authenticated;

-- ---------- réglages (à faire UNE fois lors d'une nouvelle installation) ----------
-- Remplacez VOTRE-CODE par le code d'accès choisi (8 caractères minimum, en MAJUSCULES)
-- et le canal par une chaîne aléatoire longue (elle ne doit pas être devinable).
--
-- insert into ec_private.settings (id, admin_hash, channel)
-- values (1, extensions.crypt('VOTRE-CODE', extensions.gen_salt('bf', 8)), 'ec-admin-' || encode(extensions.gen_random_bytes(12), 'hex'))
-- on conflict (id) do update set admin_hash = excluded.admin_hash, channel = excluded.channel;
