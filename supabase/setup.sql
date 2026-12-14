begin;
create table if not exists public.beta_usage (
  user_id uuid references auth.users on delete cascade,
  period text not null,
  scans int not null default 0, questions int not null default 0, drafts int not null default 0,
  primary key (user_id, period)
);
create table if not exists public.plan_interest (
  user_id uuid primary key references auth.users on delete cascade,
  plan text check (plan in ('pro','business','single'))
);
create table if not exists public.model_calls (
  day date primary key, calls integer not null
);
alter table public.beta_usage enable row level security;
alter table public.plan_interest enable row level security;
alter table public.model_calls enable row level security;
revoke all on public.beta_usage, public.plan_interest, public.model_calls from anon, authenticated, public;
grant select, insert, update on public.beta_usage, public.plan_interest, public.model_calls to service_role;

create or replace function public.record_beta_use(uid uuid, metric text, bucket text)
returns void language sql security invoker set search_path = '' as $$
  insert into public.beta_usage as u (user_id, period, scans, questions, drafts)
  values (uid, bucket, (metric='scans')::int, (metric='questions')::int, (metric='drafts')::int)
  on conflict (user_id, period) do update set
    scans=u.scans+excluded.scans, questions=u.questions+excluded.questions, drafts=u.drafts+excluded.drafts;
$$;
create or replace function public.reserve_model_call(cap integer)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  if cap is null or cap < 1 then return false; end if;
  insert into public.model_calls as m values ((now() at time zone 'UTC')::date,1)
  on conflict (day) do update set calls=m.calls+1 where m.calls < cap;
  return found;
end;
$$;
revoke execute on function public.record_beta_use(uuid,text,text), public.reserve_model_call(integer) from public, anon, authenticated;
grant execute on function public.record_beta_use(uuid,text,text), public.reserve_model_call(integer) to service_role;
commit;
