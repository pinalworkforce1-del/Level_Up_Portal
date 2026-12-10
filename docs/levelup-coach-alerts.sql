
create extension if not exists pg_cron;
create extension if not exists pg_net;
create schema levelup_alert_private;
revoke all on schema levelup_alert_private from public,anon,authenticated;
grant usage on schema levelup_alert_private to service_role;
create table public.levelup_coach_alert_preferences(staff_id uuid primary key references public.levelup_staff_directory(id) on delete cascade,enabled boolean not null default true,updated_at timestamptz not null default now());
create table public.levelup_coach_alert_config(id boolean primary key check(id),token_hash text not null,rollout_at timestamptz not null default now(),enabled boolean not null default true);
create table public.levelup_coach_alert_queue(id uuid primary key default gen_random_uuid(),person_key text not null,module_id text not null,title text not null,staff_id uuid not null,recipient_email text not null,credential_scope text not null,completed_at timestamptz not null,created_at timestamptz not null default now(),processed_at timestamptz,status text not null default 'queued' check(status in ('queued','reserved','sent','failed','unknown','disabled')),provider_id text,unique(person_key,module_id));
alter table public.levelup_coach_alert_preferences enable row level security;
alter table public.levelup_coach_alert_config enable row level security;
alter table public.levelup_coach_alert_queue enable row level security;
revoke all on public.levelup_coach_alert_preferences,public.levelup_coach_alert_config,public.levelup_coach_alert_queue from public,anon,authenticated,service_role;
grant select,insert,update on public.levelup_coach_alert_preferences to service_role;
grant select on public.levelup_coach_alert_config to service_role;
grant select,insert,update on public.levelup_coach_alert_queue to service_role;
create table levelup_alert_private.seen(person_key text not null,module_id text not null,primary key(person_key,module_id));
alter table levelup_alert_private.seen enable row level security;
grant select,insert on levelup_alert_private.seen to service_role;
create index levelup_alert_queue_status_idx on public.levelup_coach_alert_queue(status,created_at);
create function levelup_alert_private.titles() returns table(module_id text,title text) language sql immutable set search_path='' as $$values
 ('discovery','Discovery'),('resume-district','Resume District'),('confidence-checkpoint','Confidence Checkpoint'),('interview-arena','Interview Arena'),('first-day-challenge','First Day Challenge'),('shadow-passage','Shadow Passage'),('money-moves','Money Moves'),('discover-me','Discover Me (O*NET)'),('my-path-forward','My Path Forward'),('explore-careers','Explore Careers'),('work-life-plan','Work + Life Plan'),('ready2work-soft-skills','Soft Skills Synergy'),('ready2work-resume-rise','Resume Rise'),('ready2work-interview-scenarios','Interview Intelligence scenarios'),('first30','The First 30')$$;
create function levelup_alert_private.current_completions() returns table(raw_key text,person_key text,module_id text,completed_at timestamptz) language sql stable set search_path='' as $$
 select 'auth:'||p.user_id,'auth:'||p.user_id,p.module_id,p.completed_at from public.module_progress p join levelup_alert_private.titles() t on t.module_id=p.module_id where p.is_complete
 union all
 select 'fac:'||p.participant_id,case when f.auth_user_id is not null then 'auth:'||f.auth_user_id else 'fac:'||p.participant_id end,p.module_id,p.completed_at from public.facilitated_progress p join public.facilitated_participants f on f.id=p.participant_id join levelup_alert_private.titles() t on t.module_id=p.module_id where p.is_complete
$$;
-- Existing completions are deliberately recorded without notification, including linked aliases.
insert into levelup_alert_private.seen select raw_key,module_id from levelup_alert_private.current_completions() union select person_key,module_id from levelup_alert_private.current_completions() on conflict do nothing;
create function levelup_alert_private.recipient(p_person text) returns table(staff_id uuid,recipient_email text,credential_scope text,display_name text) language sql stable set search_path='' as $$
 with identity as (
 select p.display_name,p.county,p.user_id as uid,null::uuid as fid from public.profiles p where p_person='auth:'||p.user_id and p.role='participant'
 union all
 select f.display_name,f.county,null::uuid,f.id from public.facilitated_participants f where p_person='fac:'||f.id and f.auth_user_id is null
 ), scoped as (
 select i.*,coalesce(i.county,(select min(f.county) from public.facilitated_participants f where f.auth_user_id=i.uid)) as scope from identity i
 where not exists(select 1 from public.facilitated_participants f where f.auth_user_id=i.uid and f.county is not null and i.county is not null and f.county<>i.county)
 and (select count(distinct f.county) from public.facilitated_participants f where f.auth_user_id=i.uid)<=1
 ), assignment as (
 select i.*,a.primary_staff_email from scoped i join public.levelup_participant_assignments a on a.person_key=p_person
 where i.scope in ('Pinal','Northern','UFO - Eastern New Mexico')
 and not exists(select 1 from public.facilitated_participants f join public.levelup_participant_assignments b on b.person_key='fac:'||f.id where f.auth_user_id=i.uid and lower(b.primary_staff_email)<>lower(a.primary_staff_email))
 )
 select s.id,s.email_normalized,a.scope,a.display_name from assignment a join public.levelup_staff_directory s on s.email_normalized=lower(a.primary_staff_email)
 left join public.levelup_coach_alert_preferences pref on pref.staff_id=s.id
 where s.enabled and s.role in ('coach','admin') and (s.county_scope is null or s.county_scope=a.scope) and s.email_normalized ~* '^[^@[:space:]]+@eckerd\.org$' and coalesce(pref.enabled,true)
$$;
create function public.levelup_alert_recipient(p_person text) returns table(staff_id uuid,recipient_email text,credential_scope text,display_name text) language sql stable security invoker set search_path='' as $$select * from levelup_alert_private.recipient(p_person)$$;
create function public.claim_levelup_coach_alerts(p_token text) returns setof public.levelup_coach_alert_queue language plpgsql security invoker set search_path='' as $$
declare cfg public.levelup_coach_alert_config%rowtype; remaining int; c record; target record; already_seen boolean;
begin
 if p_token is null or p_token !~ '^[a-f0-9]{64}$' then return; end if;
 select * into cfg from public.levelup_coach_alert_config where id=true and enabled and token_hash=encode(extensions.digest(p_token,'sha256'),'hex');
 if not found then return; end if;
 perform pg_catalog.pg_advisory_xact_lock(193820612,904);
 for c in select cc.person_key,cc.module_id,min(cc.completed_at) as completed_at,array_agg(distinct cc.raw_key) as raw_keys from levelup_alert_private.current_completions() cc group by cc.person_key,cc.module_id loop
  select exists(select 1 from levelup_alert_private.seen s where s.module_id=c.module_id and (s.person_key=c.person_key or s.person_key=any(c.raw_keys) or exists(select 1 from public.facilitated_participants f where c.person_key='auth:'||f.auth_user_id and s.person_key='fac:'||f.id))) into already_seen;
  insert into levelup_alert_private.seen(person_key,module_id) select unnest(c.raw_keys||array[c.person_key]),c.module_id on conflict do nothing;
  if already_seen or c.completed_at is null or c.completed_at<=cfg.rollout_at or c.completed_at<now()-interval '24 hours' or c.completed_at>now()+interval '5 minutes' then continue; end if;
  select * into target from levelup_alert_private.recipient(c.person_key);
  if found then
   insert into public.levelup_coach_alert_queue(person_key,module_id,title,staff_id,recipient_email,credential_scope,completed_at) select c.person_key,c.module_id,t.title,target.staff_id,target.recipient_email,target.credential_scope,c.completed_at from levelup_alert_private.titles() t where t.module_id=c.module_id on conflict do nothing;
  end if;
 end loop;
 update public.levelup_coach_alert_queue set status='disabled',processed_at=now() where status='queued' and completed_at<now()-interval '24 hours';
 update public.levelup_coach_alert_queue set status='unknown',processed_at=now() where status='reserved' and processed_at<now()-interval '15 minutes';
 select greatest(0,10-count(*)::int) into remaining from public.levelup_coach_alert_queue where status in ('reserved','sent','failed','unknown') and processed_at>=now()-interval '24 hours';
 return query with batch as (select q.id from public.levelup_coach_alert_queue q where q.status='queued' order by q.created_at,q.id limit least(3,remaining) for update skip locked)
 update public.levelup_coach_alert_queue q set status='reserved',processed_at=now() from batch where q.id=batch.id returning q.*;
end $$;
revoke all on all functions in schema levelup_alert_private from public,anon,authenticated;
grant execute on all functions in schema levelup_alert_private to service_role;
revoke all on function public.claim_levelup_coach_alerts(text),public.levelup_alert_recipient(text) from public,anon,authenticated;
grant execute on function public.claim_levelup_coach_alerts(text),public.levelup_alert_recipient(text) to service_role;
-- Generate token inside database; plaintext stays in Vault, only hash in config.
do $$declare token text:=encode(extensions.gen_random_bytes(32),'hex');begin
 perform vault.create_secret(token,'levelup_coach_alert_scheduler_v1');
 insert into public.levelup_coach_alert_config(id,token_hash) values(true,encode(extensions.digest(token,'sha256'),'hex'));
end$$;
notify pgrst,'reload schema';