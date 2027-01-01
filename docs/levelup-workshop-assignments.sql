create table public.levelup_workshop_assignments (
 id uuid primary key default gen_random_uuid(),
 participant_id uuid not null references auth.users(id) on delete cascade,
 workshop text not null check (workshop in ('resume','interviews','soft-skills')),
 due_date date,
 assigned_by text not null,
 assigned_at timestamptz not null default now(),
 section_mask integer not null default 0,
 started_at timestamptz,
 last_activity_at timestamptz,
 completed_at timestamptz,
 cancelled_at timestamptz,
 unique(participant_id,workshop),
 check(section_mask >= 0 and section_mask <= case when workshop='interviews' then 255 else 127 end),
 check(completed_at is null or section_mask = case when workshop='interviews' then 255 else 127 end)
);
alter table public.levelup_workshop_assignments enable row level security;
revoke all on public.levelup_workshop_assignments from public, anon, authenticated;
grant select,insert,update,delete on public.levelup_workshop_assignments to service_role;
create function public.levelup_workshop_assign(p_id uuid,p_workshops text[],p_due date,p_actor text)
returns setof public.levelup_workshop_assignments language sql security invoker set search_path='' as $$
 insert into public.levelup_workshop_assignments as a (participant_id,workshop,due_date,assigned_by)
 select p_id,w,p_due,p_actor from unnest(p_workshops) w
 on conflict(participant_id,workshop) do update set
 due_date=excluded.due_date, assigned_by=excluded.assigned_by,
 assigned_at=case when a.cancelled_at is not null then now() else a.assigned_at end, cancelled_at=null
 returning a.*;
$$;
create function public.levelup_workshop_progress(p_id uuid,p_assignment uuid,p_mask integer,p_complete boolean)
returns setof public.levelup_workshop_assignments language plpgsql security invoker set search_path='' as $$
declare a public.levelup_workshop_assignments; max_mask integer; merged integer;
begin
 select * into a from public.levelup_workshop_assignments where id=p_assignment and participant_id=p_id and cancelled_at is null for update;
 if not found then return; end if;
 max_mask:=case when a.workshop='interviews' then 255 else 127 end;
 if p_mask is null or p_mask<0 or p_mask>max_mask then raise exception 'Invalid progress'; end if;
 merged:=a.section_mask | p_mask;
 if p_complete and merged<>max_mask then raise exception 'Visit every section before completing the workshop'; end if;
 return query update public.levelup_workshop_assignments as w set section_mask=merged,
 started_at=coalesce(w.started_at,case when merged>0 then now() end),
 last_activity_at=case when w.section_mask<>merged or (p_complete and w.completed_at is null) then now() else w.last_activity_at end,
 completed_at=case when p_complete then coalesce(w.completed_at,now()) else w.completed_at end
 where w.id=a.id returning w.*;
end;
$$;
revoke all on function public.levelup_workshop_assign(uuid,text[],date,text) from public,anon,authenticated;
revoke all on function public.levelup_workshop_progress(uuid,uuid,integer,boolean) from public,anon,authenticated;
grant execute on function public.levelup_workshop_assign(uuid,text[],date,text) to service_role;
grant execute on function public.levelup_workshop_progress(uuid,uuid,integer,boolean) to service_role;
