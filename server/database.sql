-- 3D Studio visit statistics. All rules live here; proxy.mjs only passes requests to api().
create extension if not exists pgcrypto;
create table if not exists sessions(sid text primary key, vid text not null, started timestamptz not null default now(), last_seen timestamptz not null default now(), device text, os text, os_version text, browser text, browser_version text, screen text, lang text, utm_source text, utm_medium text, utm_campaign text, referrer text);
create index if not exists sessions_started on sessions(started);
create table if not exists views(id text primary key, sid text not null references sessions on delete cascade, tool text not null, started timestamptz not null default now(), last_seen timestamptz not null default now(), seconds int not null default 0, reload boolean not null default false);
create index if not exists views_started on views(started);
create index if not exists views_sid on views(sid);
create table if not exists events(n bigserial primary key, at timestamptz not null default now(), sid text not null references sessions on delete cascade, view_id text, tool text not null, kind text not null, detail text);
create index if not exists events_at on events(at);
create index if not exists events_sid on events(sid);
create table if not exists admin(one boolean primary key default true check(one), hash text not null);
create table if not exists logins(token_hash text primary key, expires timestamptz not null);
create table if not exists failed_logins(who text not null, at timestamptz not null default now());

create or replace function set_admin_password(p text) returns text language plpgsql as $f$
begin
  if length(p) < 12 then return 'Too short: use at least 12 characters. Nothing was changed.'; end if;
  insert into admin(hash) values (crypt(p, gen_salt('bf', 12))) on conflict(one) do update set hash = excluded.hash;
  delete from logins; delete from failed_logins;
  return 'Password saved. You can now sign in to the portal.';
end $f$;
revoke all on function set_admin_password(text) from public;

create or replace function hit(b jsonb) returns boolean language plpgsql as $f$
declare s text := b->>'sid'; v text := b->>'view'; t text := b->>'tool'; d jsonb := coalesce(b->'info','{}'); e jsonb; secs int;
begin
  if s is null or v is null or b->>'vid' is null or s !~ '^[a-zA-Z0-9-]{8,40}$' or v !~ '^[a-zA-Z0-9-]{8,40}$' or (b->>'vid') !~ '^[a-zA-Z0-9-]{8,40}$'
     or t is null or t not in ('home','viewer','studio','stage','drums') then return false; end if;
  -- ceilings, so nobody can fill the database with junk
  if (select count(*) from sessions where started > now() - interval '1 hour') > 600 or (select count(*) from views where sid = s) > 200 then return false; end if;
  insert into sessions(sid,vid,device,os,os_version,browser,browser_version,screen,lang,utm_source,utm_medium,utm_campaign,referrer)
  values (s, b->>'vid', left(d->>'device',20), left(d->>'os',20), left(d->>'osVersion',20), left(d->>'browser',30), left(d->>'browserVersion',20), left(d->>'screen',20), left(d->>'lang',20),
    left(b#>>'{utm,source}',60), left(b#>>'{utm,medium}',60), left(b#>>'{utm,campaign}',60), left(b->>'referrer',100))
  on conflict (sid) do update set last_seen = now();
  secs := case when b->>'seconds' ~ '^[0-9]{1,6}$' then least((b->>'seconds')::int, 86400) else 0 end;
  insert into views(id,sid,tool,seconds,reload) values (v, s, t, secs, coalesce(b->>'reload' = 'true', false))
  on conflict (id) do update set seconds = greatest(views.seconds, excluded.seconds), last_seen = now() where views.sid = excluded.sid;
  if jsonb_typeof(b->'events') = 'array' then
    for e in select value from jsonb_array_elements(b->'events') limit 10 loop
      if e->>'kind' in ('ready','camera_ok','camera_fail','error','load_fail','message') and (select count(*) from events where sid = s) < 150 then
        insert into events(sid,view_id,tool,kind,detail) values (s, v, t, e->>'kind', left(e->>'detail',300));
      end if;
    end loop;
  end if;
  return true;
end $f$;

create or replace function report(period text, zone text) returns json language plpgsql as $f$
declare unit text; span interval; tz text; since timestamptz; bad text[] := array['error','camera_fail','load_fail','message']; out json;
begin
  select u, i into unit, span from (values ('hour','hour',interval '48 hours'),('day','day',interval '30 days'),('month','month',interval '12 months'),('year','year',interval '10 years')) x(p,u,i) where p = period;
  if unit is null then unit := 'day'; span := interval '30 days'; end if;
  select coalesce((select name from pg_timezone_names where name = zone), 'UTC') into tz;
  since := now() - span;
  with s as (
    select x.*, coalesce((select sum(seconds) from views v where v.sid = x.sid),0) as seconds,
      (select count(*) from views v where v.sid = x.sid and v.reload) as reloads,
      (select count(*) from events e where e.sid = x.sid and e.kind = any(bad)) as problems
    from sessions x where x.started > since
  ), g as (
    select k.kind, k.name, count(*) as visits, count(distinct s.vid) as people, count(*) filter (where s.problems > 0) as with_problems
    from s cross join lateral (values ('devices', coalesce(s.device,'unknown')), ('systems', coalesce(s.os,'unknown')), ('browsers', coalesce(s.browser,'unknown'))) k(kind,name)
    group by 1,2
  )
  select json_build_object(
    'totals', (select json_build_object('visits', count(*), 'people', count(distinct vid), 'last_activity', (select max(last_seen) from sessions),
        'here_now', (select count(*) from sessions where last_seen > now() - interval '2 minutes'),
        'avg_seconds', coalesce(round(avg(seconds)),0), 'total_seconds', coalesce(sum(seconds),0),
        'reloaded', count(*) filter (where reloads >= 1), 'reloaded_twice', count(*) filter (where reloads >= 2), 'with_problems', count(*) filter (where problems > 0)) from s),
    'tools', (select coalesce(json_agg(t order by t.total_seconds desc),'[]') from (select v.tool, count(*) as opens, count(distinct s.vid) as people, sum(v.seconds) as total_seconds,
        round(avg(v.seconds)) as avg_seconds, count(*) filter (where v.reload) as reloads, max(v.last_seen) as last_used from views v join sessions s using(sid) where v.started > since group by 1) t),
    'health', (select coalesce(json_agg(h),'[]') from (select tool, count(*) filter (where kind='ready') as loaded, count(*) filter (where kind='camera_ok') as camera_ok,
        count(*) filter (where kind='camera_fail') as camera_fail, count(*) filter (where kind in ('error','load_fail','message')) as errors,
        max(at) filter (where kind in ('ready','camera_ok')) as last_ok, max(at) filter (where kind = any(bad)) as last_problem from events where at > now() - interval '24 hours' group by 1) h),
    'timeline', (select coalesce(json_agg(t order by t.at),'[]') from (select to_char(date_trunc(unit, started at time zone tz), 'YYYY-MM-DD HH24:00') as at, count(*) as visits, count(distinct vid) as people from s group by 1) t),
    'devices', (select coalesce(json_agg(g order by visits desc),'[]') from g where kind='devices'),
    'systems', (select coalesce(json_agg(g order by visits desc),'[]') from g where kind='systems'),
    'browsers', (select coalesce(json_agg(g order by visits desc),'[]') from g where kind='browsers'),
    'sources', (select coalesce(json_agg(t order by t.visits desc),'[]') from (select coalesce(utm_source,'(no link tag)') as name, utm_medium as medium, utm_campaign as campaign,
        count(*) as visits, count(distinct vid) as people, round(avg(seconds)) as avg_seconds, max(last_seen) as last_visit from s group by 1,2,3 order by 4 desc limit 50) t),
    'problems', (select coalesce(json_agg(t order by t.at desc),'[]') from (select e.at, e.tool, e.kind, e.detail, x.device, x.os, x.os_version, x.browser, x.browser_version
        from events e join sessions x using(sid) where e.kind = any(bad) and e.at > since order by e.at desc limit 100) t),
    'visits', (select coalesce(json_agg(t order by t.last_seen desc),'[]') from (select started, last_seen, left(vid,6) as person, device, os, os_version, browser, browser_version, screen,
        coalesce(utm_source, referrer) as came_from, (select string_agg(distinct tool, ', ') from views v where v.sid = s.sid) as tools, seconds, reloads, problems from s order by last_seen desc limit 100) t)
  ) into out;
  return out;
end $f$;

create or replace function api(path text, body text, auth text, ip text) returns json language plpgsql as $f$
declare b jsonb; who_hash text; token text; ok boolean;
begin
  begin b := body::jsonb; exception when others then return json_build_object('status',400,'body',null); end;
  if path = '/hit' then return json_build_object('status', case when hit(b) then 200 else 400 end, 'body', null); end if;
  if path = '/login' then
    who_hash := encode(digest(trim(split_part(ip, ',', 1)), 'sha256'), 'hex');
    delete from failed_logins where at < now() - interval '15 minutes';
    if (select count(*) from failed_logins f where f.who = who_hash) >= 5 or (select count(*) from failed_logins) >= 100 then
      return json_build_object('status',429,'body',json_build_object('error','Too many wrong tries. Wait 15 minutes.')); end if;
    select hash = crypt(left(coalesce(b->>'password',''),72), hash) into ok from admin;
    if ok is null then return json_build_object('status',409,'body',json_build_object('error','No password has been set yet.')); end if;
    if not ok then insert into failed_logins(who) values (who_hash);
      return json_build_object('status',401,'body',json_build_object('error','Wrong password.')); end if;
    token := encode(gen_random_bytes(32), 'hex');
    delete from logins where expires < now();
    insert into logins values (encode(digest(token,'sha256'),'hex'), now() + interval '12 hours');
    return json_build_object('status',200,'body',json_build_object('token',token));
  end if;
  token := regexp_replace(auth, '^Bearer ', '');
  if length(token) <> 64 or not exists(select 1 from logins where token_hash = encode(digest(token,'sha256'),'hex') and expires > now()) then
    return json_build_object('status',401,'body',json_build_object('error','Sign in first.')); end if;
  if path = '/report' then return json_build_object('status',200,'body',report(b->>'period', b->>'zone')); end if;
  if path = '/logout' then delete from logins where token_hash = encode(digest(token,'sha256'),'hex'); return json_build_object('status',200,'body',null); end if;
  return json_build_object('status',404,'body',null);
end $f$;
