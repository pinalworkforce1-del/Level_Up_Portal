-- Level Up communications: independent of BOOST, private server-only records.
create table public.levelup_comms_regions (
 region_key text primary key, credential_scope text not null, label text not null,
 interest_url text not null, enabled boolean not null default true,
 participant_send_enabled boolean not null default false
);
alter table public.levelup_comms_regions enable row level security;
revoke all on public.levelup_comms_regions from public,anon,authenticated,service_role;
grant select on public.levelup_comms_regions to service_role;
insert into public.levelup_comms_regions(region_key,credential_scope,label,interest_url) values
 ('pinal','Pinal','RISE — Pinal','https://forms.cloud.microsoft/r/3YtnVLcUxa'),
 ('coconino','Northern','EXPLO — Coconino','https://forms.cloud.microsoft/r/LinEvS5w8i'),
 ('neaz','Northern','EXPLO — Northeastern Arizona','https://forms.cloud.microsoft/r/PPzF5k4NEe'),
 ('ufo','UFO - Eastern New Mexico','UFO — Eastern New Mexico','https://forms.cloud.microsoft/r/emA5uQwKz0');
create table public.levelup_comms_log (
 id uuid primary key,staff_id uuid not null,coach_email text not null,
 region_key text not null references public.levelup_comms_regions(region_key),
 person_key text,recipient_email text not null,intended_recipient_email text not null,
 template_key text not null,subject text not null,mode text not null check(mode in('test','participant')),
 status text not null default 'reserved' check(status in('reserved','accepted','failed','unknown')),
 provider_id text,created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
alter table public.levelup_comms_log enable row level security;
revoke all on public.levelup_comms_log from public,anon,authenticated,service_role;
grant select,insert,update on public.levelup_comms_log to service_role;
create index levelup_comms_log_created_idx on public.levelup_comms_log(created_at);
create index levelup_comms_log_staff_idx on public.levelup_comms_log(staff_id,created_at desc);
create index levelup_comms_log_region_idx on public.levelup_comms_log(region_key,created_at desc);
create function public.reserve_levelup_comms(p_id uuid,p_staff uuid,p_coach text,p_region text,p_person text,p_to text,p_intended text,p_template text,p_subject text,p_mode text)
returns text language plpgsql security invoker set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(193820612,903);
 if not exists(select 1 from public.levelup_staff_directory s join public.levelup_comms_regions r on r.region_key=p_region and r.enabled where s.id=p_staff and s.email_normalized=p_coach and s.enabled and s.role in ('coach','admin') and (s.county_scope is null or s.county_scope=r.credential_scope) and (p_mode='test' or (r.participant_send_enabled and p_coach ~* '^[^@[:space:]]+@eckerd\.org$'))) then return 'forbidden'; end if;
 if exists(select 1 from public.levelup_comms_log where id=p_id) then return 'duplicate'; end if;
 if (select count(*) from public.levelup_comms_log where created_at>=now()-interval '24 hours')>=15 then return 'daily_limit'; end if;
 if (select count(*) from public.levelup_comms_log where staff_id=p_staff and created_at>=now()-interval '24 hours')>=5 then return 'coach_limit'; end if;
 if (select count(*) from public.levelup_comms_log where region_key=p_region and created_at>=now()-interval '24 hours')>=15 then return 'region_limit'; end if;
 if (select count(*) from public.levelup_comms_log where created_at>=now()-interval '30 days')>=300 then return 'monthly_limit'; end if;
 insert into public.levelup_comms_log(id,staff_id,coach_email,region_key,person_key,recipient_email,intended_recipient_email,template_key,subject,mode)
 values(p_id,p_staff,p_coach,p_region,p_person,p_to,p_intended,p_template,p_subject,p_mode);
 return 'reserved';
end $$;
revoke all on function public.reserve_levelup_comms(uuid,uuid,text,text,text,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.reserve_levelup_comms(uuid,uuid,text,text,text,text,text,text,text,text) to service_role;
notify pgrst,'reload schema';