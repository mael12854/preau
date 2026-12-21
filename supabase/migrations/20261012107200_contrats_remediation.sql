-- Contrats de remédiation : engagements réciproques élève ↔ professeur sur une période, point d'étape,
-- suivi de chaque engagement, signatures (élève, professeur, responsable légal) et clôture (« contrat tenu » ou non).

create table public.remediation_contracts (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id),
  number integer not null,
  student_id uuid not null references public.students (profile_id),
  teacher_id uuid not null references public.profiles (id),
  title text not null default 'Contrat de remédiation' check (char_length(title) between 1 and 120),
  subtitle text check (subtitle is null or char_length(subtitle) <= 160),
  context text check (context is null or char_length(context) <= 2000),
  period_label text check (period_label is null or char_length(period_label) <= 80),
  duration text check (duration is null or char_length(duration) <= 200),
  starts_on date not null default current_date,
  checkpoint_on date,
  ends_on date,
  reward text check (reward is null or char_length(reward) <= 1000),
  fallback text check (fallback is null or char_length(fallback) <= 1000),
  checkpoint_notes text check (checkpoint_notes is null or char_length(checkpoint_notes) <= 4000),
  status text not null default 'en_cours' check (status in ('en_cours', 'tenu', 'non_tenu', 'annule')),
  closed_at timestamptz,
  signed_student_at timestamptz,
  signed_teacher_at timestamptz,
  signed_guardian_at timestamptz,
  signed_guardian_by uuid references public.profiles (id),
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (school_id, number)
);
create index on public.remediation_contracts (student_id);
create index on public.remediation_contracts (teacher_id);

create table public.remediation_commitments (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.remediation_contracts (id),
  side text not null check (side in ('eleve', 'prof')),
  position smallint not null default 0,
  text text not null check (char_length(text) between 1 and 300),
  -- Suivi : tenu, à revoir, ou pas encore évalué (nul).
  status text check (status is null or status in ('tenu', 'a_revoir')),
  updated_at timestamptz not null default now()
);
create index on public.remediation_commitments (contract_id, side, position);

alter table public.remediation_contracts enable row level security;
alter table public.remediation_commitments enable row level security;

-- Lecture : l'élève et sa famille, le professeur du contrat, la vie scolaire et la direction de l'établissement.
create or replace function private.can_see_contract(p_contract uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.remediation_contracts c
     where c.id = p_contract and c.status <> 'annule' and (
           private.is_family_of(c.student_id)
        or c.teacher_id = private.me()
        or (private.my_kind() in ('direction', 'cpe', 'secretariat') and c.school_id = private.my_school())))
$$;
-- Gestion : le professeur du contrat, la vie scolaire et la direction.
create or replace function private.can_manage_contract(p_contract uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.remediation_contracts c
     where c.id = p_contract and (
           c.teacher_id = private.me()
        or (private.my_kind() in ('direction', 'cpe') and c.school_id = private.my_school())))
$$;
grant execute on function private.can_see_contract(uuid), private.can_manage_contract(uuid) to authenticated;

create policy "contrats de remédiation : élève, famille, professeur, vie scolaire" on public.remediation_contracts
  for select to authenticated using ((select private.can_see_contract(id)));
create policy "engagements : comme le contrat" on public.remediation_commitments
  for select to authenticated using ((select private.can_see_contract(contract_id)));
revoke all on public.remediation_contracts, public.remediation_commitments from anon;
revoke insert, update on public.remediation_contracts, public.remediation_commitments from authenticated;

-- Message aux responsables de l'élève (ou à l'élève sans responsable) et à l'élève.
create or replace function private.notify_contract(p_contract uuid, p_subject text, p_body text)
returns void language plpgsql security definer set search_path = '' as $$
declare c public.remediation_contracts; v_id uuid;
begin
  select * into c from public.remediation_contracts where id = p_contract;
  insert into public.messages (school_id, sender_id, subject, body) values (c.school_id, coalesce(private.me(), c.teacher_id), p_subject, p_body)
  returning id into v_id;
  insert into public.message_recipients (message_id, recipient_id)
  select v_id, g.guardian_id from public.guardians g where g.student_id = c.student_id and g.guardian_id <> coalesce(private.me(), c.teacher_id)
  union select v_id, c.student_id where c.student_id <> coalesce(private.me(), c.teacher_id)
  on conflict do nothing;
end $$;
revoke all on function private.notify_contract(uuid, text, text) from public, anon, authenticated;

-- Créer un contrat : un professeur de l'élève, ou la vie scolaire / la direction (le professeur du contrat est alors choisi).
create or replace function public.create_remediation_contract(
  p_student uuid, p_teacher uuid, p_title text, p_subtitle text, p_context text, p_period text, p_duration text,
  p_starts date, p_checkpoint date, p_ends date, p_reward text, p_fallback text, p_student_items text[], p_teacher_items text[]
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_school uuid := private.my_school(); v_teacher uuid; v_kind text := private.my_kind(); v_no integer; t text; i integer;
begin
  if private.me() is null or not (
       (v_kind = 'prof' and private.teaches_student(p_student))
       or (v_kind in ('direction', 'cpe') and private.can_see_student(p_student))) then
    raise exception 'Seuls les professeurs de l''élève, la vie scolaire et la direction établissent un contrat.' using errcode = '42501';
  end if;
  v_teacher := case when v_kind = 'prof' then private.me() else coalesce(p_teacher, private.me()) end;
  if not exists (select 1 from public.profiles where id = v_teacher and school_id = v_school) then
    raise exception 'Choisissez un professeur de l''établissement.';
  end if;
  if coalesce(cardinality(array_remove(p_student_items, '')), 0) = 0 or coalesce(cardinality(array_remove(p_teacher_items, '')), 0) = 0 then
    raise exception 'Ajoutez au moins un engagement de l''élève et un du professeur.';
  end if;
  if p_ends is not null and p_starts is not null and p_ends < p_starts then raise exception 'La fin du contrat est avant son début.'; end if;
  select coalesce(max(number), 0) + 1 into v_no from public.remediation_contracts where school_id = v_school;
  insert into public.remediation_contracts (school_id, number, student_id, teacher_id, title, subtitle, context, period_label, duration,
    starts_on, checkpoint_on, ends_on, reward, fallback, created_by)
  values (v_school, v_no, p_student, v_teacher, coalesce(nullif(trim(p_title), ''), 'Contrat de remédiation'), nullif(trim(p_subtitle), ''),
    nullif(trim(p_context), ''), nullif(trim(p_period), ''), nullif(trim(p_duration), ''), coalesce(p_starts, current_date), p_checkpoint, p_ends,
    nullif(trim(p_reward), ''), nullif(trim(p_fallback), ''), private.me())
  returning id into v_id;
  i := 0;
  foreach t in array coalesce(p_student_items, '{}') loop
    if trim(coalesce(t, '')) <> '' then
      insert into public.remediation_commitments (contract_id, side, position, text) values (v_id, 'eleve', i, left(trim(t), 300));
      i := i + 1;
    end if;
  end loop;
  i := 0;
  foreach t in array coalesce(p_teacher_items, '{}') loop
    if trim(coalesce(t, '')) <> '' then
      insert into public.remediation_commitments (contract_id, side, position, text) values (v_id, 'prof', i, left(trim(t), 300));
      i := i + 1;
    end if;
  end loop;
  perform private.notify_contract(v_id, 'Contrat de remédiation n° ' || lpad(v_no::text, 3, '0'),
    'Bonjour,' || E'\n\n' || 'Un contrat de remédiation vient d''être établi pour '
    || (select display_name from public.profiles where id = p_student) || '. Vous pouvez le lire et le signer dans Préau : Contrats de remédiation.');
  return v_id;
end $$;

-- Suivi d'un engagement : tenu, à revoir, ou nul (pas encore évalué).
create or replace function public.set_commitment_status(p_item uuid, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_contract uuid;
begin
  select contract_id into v_contract from public.remediation_commitments where id = p_item;
  if v_contract is null or not private.can_manage_contract(v_contract) then raise exception 'Engagement introuvable' using errcode = '42501'; end if;
  if p_status is not null and p_status not in ('tenu', 'a_revoir') then raise exception 'Suivi invalide.'; end if;
  if exists (select 1 from public.remediation_contracts where id = v_contract and status <> 'en_cours') then raise exception 'Le contrat est clôturé.'; end if;
  update public.remediation_commitments set status = p_status, updated_at = now() where id = p_item;
end $$;

-- Point d'étape : date et remarques.
create or replace function public.set_contract_checkpoint(p_contract uuid, p_date date, p_notes text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.can_manage_contract(p_contract) then raise exception 'Contrat introuvable' using errcode = '42501'; end if;
  update public.remediation_contracts set checkpoint_on = p_date, checkpoint_notes = nullif(left(trim(coalesce(p_notes, '')), 4000), '')
   where id = p_contract and status = 'en_cours';
  if not found then raise exception 'Le contrat est clôturé.'; end if;
end $$;

-- Signer : l'élève, le professeur du contrat, ou un responsable légal de l'élève.
create or replace function public.sign_remediation_contract(p_contract uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare c public.remediation_contracts;
begin
  select * into c from public.remediation_contracts where id = p_contract and status <> 'annule';
  if c.id is null or private.me() is null then raise exception 'Contrat introuvable' using errcode = '42501'; end if;
  if c.student_id = private.me() then
    update public.remediation_contracts set signed_student_at = coalesce(signed_student_at, now()) where id = c.id;
    return 'eleve';
  elsif c.teacher_id = private.me() then
    update public.remediation_contracts set signed_teacher_at = coalesce(signed_teacher_at, now()) where id = c.id;
    return 'prof';
  elsif exists (select 1 from public.guardians g where g.student_id = c.student_id and g.guardian_id = private.me()) then
    update public.remediation_contracts set signed_guardian_at = coalesce(signed_guardian_at, now()), signed_guardian_by = coalesce(signed_guardian_by, private.me())
     where id = c.id;
    return 'responsable';
  end if;
  raise exception 'Seuls l''élève, son professeur et ses responsables signent ce contrat.' using errcode = '42501';
end $$;

-- Clôturer : contrat tenu (badge) ou non tenu ; ou annuler (le contrat disparaît pour tout le monde).
create or replace function public.close_remediation_contract(p_contract uuid, p_outcome text)
returns void language plpgsql security definer set search_path = '' as $$
declare c public.remediation_contracts;
begin
  if not private.can_manage_contract(p_contract) then raise exception 'Contrat introuvable' using errcode = '42501'; end if;
  if p_outcome not in ('tenu', 'non_tenu', 'annule', 'en_cours') then raise exception 'Issue invalide.'; end if;
  update public.remediation_contracts set status = p_outcome, closed_at = case when p_outcome = 'en_cours' then null else now() end
   where id = p_contract returning * into c;
  if p_outcome = 'tenu' then
    perform private.notify_contract(c.id, 'Contrat tenu · n° ' || lpad(c.number::text, 3, '0'),
      'Bonjour,' || E'\n\n' || 'Bravo : le contrat de remédiation de ' || (select display_name from public.profiles where id = c.student_id)
      || ' est tenu.' || coalesce(E'\n\n' || c.reward, ''));
  end if;
end $$;

revoke all on function public.create_remediation_contract(uuid, uuid, text, text, text, text, text, date, date, date, text, text, text[], text[]),
  public.set_commitment_status(uuid, text), public.set_contract_checkpoint(uuid, date, text),
  public.sign_remediation_contract(uuid), public.close_remediation_contract(uuid, text) from public, anon;
grant execute on function public.create_remediation_contract(uuid, uuid, text, text, text, text, text, date, date, date, text, text, text[], text[]),
  public.set_commitment_status(uuid, text), public.set_contract_checkpoint(uuid, date, text),
  public.sign_remediation_contract(uuid), public.close_remediation_contract(uuid, text) to authenticated;
