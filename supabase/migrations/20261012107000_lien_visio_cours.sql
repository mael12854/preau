-- Lien de visio (Meet, Zoom, Teams…) sur un cours de l'emploi du temps, pour un cours à distance.
-- Posé par l'enseignant du cours ou le secrétariat ; visible de tous ceux qui voient le cours.
alter table public.lessons add column if not exists visio_url text
  check (visio_url is null or (visio_url ~ '^https://' and char_length(visio_url) <= 500));

-- p_scope 'one' : ce cours seulement ; 'following' : ce cours et les suivants de la même série.
-- p_url vide ou nul : retire le lien.
create or replace function public.set_lesson_visio(p_lesson uuid, p_url text, p_scope text)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_l public.lessons; v_url text := nullif(trim(p_url), ''); v_count integer;
begin
  if private.me() is null then raise exception 'Compte non rattaché à un établissement' using errcode = '42501'; end if;
  select * into v_l from public.lessons where id = p_lesson;
  if v_l.id is null or not coalesce(v_l.teacher_id = private.me()
       or (private.my_kind() = 'secretariat' and private.can_see_class(v_l.class_id)), false) then
    raise exception 'Cours introuvable' using errcode = '42501';
  end if;
  if v_url is not null and v_url !~ '^https://' then raise exception 'Le lien doit commencer par https://'; end if;
  if v_url is not null and char_length(v_url) > 500 then raise exception 'Lien trop long (500 caractères au plus).'; end if;
  if p_scope not in ('one', 'following') then raise exception 'Portée invalide.'; end if;
  if p_scope = 'one' or v_l.series_id is null then
    update public.lessons set visio_url = v_url where id = p_lesson;
  else
    update public.lessons l set visio_url = v_url
     where l.series_id = v_l.series_id and l.starts_at >= v_l.starts_at and l.teacher_id = v_l.teacher_id;
  end if;
  get diagnostics v_count = row_count;
  return v_count;
end $$;

revoke all on function public.set_lesson_visio(uuid, text, text) from public, anon;
grant execute on function public.set_lesson_visio(uuid, text, text) to authenticated;

-- Les EDT généraux renvoient aussi le lien de visio (le type de retour change : on recrée).
drop function if exists public.my_all_lessons(timestamptz, timestamptz);
create function public.my_all_lessons(p_from timestamptz, p_to timestamptz)
returns table (id uuid, starts_at timestamptz, ends_at timestamptz, room text, cancelled boolean, series_id uuid,
  teacher_id uuid, group_id uuid, subject_id text, subject_name text, subject_hue integer, class_name text,
  group_name text, school_name text, teacher_name text, who text, role text, visio_url text)
language sql stable security definer set search_path = '' as $$
  with mine as (
    select p.id, p.kind from public.profiles p
    where auth.uid() is not null
      and (p.user_id = auth.uid() or p.id in (select pl.profile_id from public.profile_links pl where pl.user_id = auth.uid()))
  ),
  pupils as (
    select m.id as student_id, null::text as who from mine m where m.kind = 'eleve'
    union
    select g.student_id, sp.first_name from mine m
      join public.guardians g on g.guardian_id = m.id join public.profiles sp on sp.id = g.student_id
    where m.kind = 'parent'
  ),
  rows as (
    select l.id, 'prof'::text as role, null::text as who from public.lessons l join mine m on m.id = l.teacher_id and m.kind = 'prof'
    where l.starts_at >= p_from and l.starts_at < p_to
    union
    select l.id, 'eleve', p.who from public.lessons l
      join pupils p on private.in_lesson(p.student_id, l.id)
    where l.starts_at >= p_from and l.starts_at < p_to
  )
  select l.id, l.starts_at, l.ends_at, l.room, l.cancelled, l.series_id, l.teacher_id, l.group_id,
         s.id, s.name, s.hue::integer, c.name, g.name, sc.name, t.display_name, r.who, r.role, l.visio_url
  from rows r
  join public.lessons l on l.id = r.id
  join public.classes c on c.id = l.class_id and not c.hidden
  join public.schools sc on sc.id = c.school_id
  join public.subjects s on s.id = l.subject_id
  join public.profiles t on t.id = l.teacher_id
  left join public.class_groups g on g.id = l.group_id
  order by l.starts_at
$$;
revoke execute on function public.my_all_lessons(timestamptz, timestamptz) from public, anon;
grant execute on function public.my_all_lessons(timestamptz, timestamptz) to authenticated;

drop function if exists public.my_teaching_lessons(timestamptz, timestamptz);
create function public.my_teaching_lessons(p_from timestamptz, p_to timestamptz)
returns table (
  id uuid, starts_at timestamptz, ends_at timestamptz, room text, cancelled boolean,
  series_id uuid, teacher_id uuid, group_id uuid,
  subject_id text, subject_name text, subject_hue integer,
  class_name text, group_name text, school_name text, teacher_name text, visio_url text
) language sql stable security definer set search_path = '' as $$
  with mine as (
    select p.id from public.profiles p
    where p.kind = 'prof' and auth.uid() is not null
      and (p.user_id = auth.uid() or p.id in (select pl.profile_id from public.profile_links pl where pl.user_id = auth.uid()))
  )
  select l.id, l.starts_at, l.ends_at, l.room, l.cancelled, l.series_id, l.teacher_id, l.group_id,
         s.id, s.name, s.hue::integer, c.name, g.name, sc.name, t.display_name, l.visio_url
  from public.lessons l
  join mine m on m.id = l.teacher_id
  join public.classes c on c.id = l.class_id and not c.hidden
  join public.schools sc on sc.id = c.school_id
  join public.subjects s on s.id = l.subject_id
  join public.profiles t on t.id = l.teacher_id
  left join public.class_groups g on g.id = l.group_id
  where l.starts_at >= p_from and l.starts_at < p_to
  order by l.starts_at
$$;
revoke all on function public.my_teaching_lessons(timestamptz, timestamptz) from public, anon;
grant execute on function public.my_teaching_lessons(timestamptz, timestamptz) to authenticated;
