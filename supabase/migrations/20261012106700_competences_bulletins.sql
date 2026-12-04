-- Bulletins : compétences par matière, ajoutées par les professeurs (nom + positionnement MI / MF / MS / TB, ou non évaluée).
alter table public.report_card_lines add column if not exists skills jsonb not null default '[]'::jsonb;

-- Compétences valides : [{ "name": "Calculer", "level": "MS" }, …], 12 au plus, noms de 1 à 80 caractères, sans doublon.
create or replace function private.clean_report_skills(p_skills jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare v jsonb := '[]'::jsonb; e jsonb; n text; l text; seen text[] := '{}';
begin
  if p_skills is null then return v; end if;
  if jsonb_typeof(p_skills) <> 'array' then raise exception 'Compétences invalides.'; end if;
  for e in select * from jsonb_array_elements(p_skills) loop
    n := left(trim(coalesce(e ->> 'name', '')), 80);
    l := coalesce(nullif(e ->> 'level', ''), 'NE');
    if n = '' then continue; end if;
    if l not in ('MI', 'MF', 'MS', 'TB', 'NE') then raise exception 'Positionnement invalide pour « % ».', n; end if;
    if lower(n) = any (seen) then continue; end if;
    seen := seen || lower(n);
    v := v || jsonb_build_object('name', n, 'level', l);
  end loop;
  if jsonb_array_length(v) > 12 then raise exception '12 compétences au plus par matière.'; end if;
  return v;
end $$;

-- Compétences d'un élève dans une matière : le professeur de la matière, ou la direction (bulletin modifiable).
create or replace function public.set_report_skills(p_report_card uuid, p_subject text, p_skills jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare v_rc public.report_cards; v jsonb := private.clean_report_skills(p_skills);
begin
  if private.me() is null then raise exception 'Compte non rattaché à un établissement' using errcode = '42501'; end if;
  select * into v_rc from public.report_cards where id = p_report_card;
  if v_rc.id is null or not coalesce(
       (private.my_kind() = 'direction' and private.can_see_student(v_rc.student_id))
       or (private.my_kind() = 'prof' and private.teaches_subject_to(v_rc.student_id, p_subject)), false) then
    raise exception 'Bulletin introuvable' using errcode = '42501';
  end if;
  if not private.report_editable(p_report_card) then
    raise exception 'Les appréciations sont figées : le conseil de classe a commencé.';
  end if;
  insert into public.report_card_lines (report_card_id, subject_id, level, comment, position, updated_by, skills)
  values (p_report_card, p_subject, 'NE', '',
          coalesce((select max(position) + 1 from public.report_card_lines where report_card_id = p_report_card), 0), private.me(), v)
  on conflict (report_card_id, subject_id) do update set skills = excluded.skills, updated_by = excluded.updated_by;
end $$;

-- Liste des compétences d'une matière pour toute la classe (un bulletin du trimestre) : chaque élève garde
-- le positionnement des compétences qui restent ; les nouvelles arrivent « non évaluées ».
create or replace function public.set_report_skill_names(p_class uuid, p_term smallint, p_seq smallint, p_subject text, p_names text[])
returns integer language plpgsql security definer set search_path = '' as $$
declare v_year text; r record; v_new jsonb; n text; v_old jsonb; v_count integer := 0;
begin
  if private.me() is null or not (
       (private.my_kind() = 'direction' and exists (select 1 from public.classes c where c.id = p_class and c.school_id = private.my_school()))
       or (private.my_kind() = 'prof' and private.gives_subject(private.me(), p_class, p_subject))) then
    raise exception 'Vous n''enseignez pas cette matière dans cette classe.' using errcode = '42501';
  end if;
  select regexp_replace(s.year_label, '^\D*', '') into v_year from public.classes c join public.schools s on s.id = c.school_id where c.id = p_class;
  for r in select rc.id from public.report_cards rc
            where rc.school_year = v_year and rc.term = p_term and rc.seq = coalesce(p_seq, 1)
              and private.in_class(rc.student_id, p_class) and private.report_editable(rc.id) loop
    select l.skills into v_old from public.report_card_lines l where l.report_card_id = r.id and l.subject_id = p_subject;
    v_new := '[]'::jsonb;
    foreach n in array coalesce(p_names, '{}') loop
      if trim(coalesce(n, '')) = '' then continue; end if;
      v_new := v_new || jsonb_build_object('name', trim(n), 'level', coalesce(
        (select x ->> 'level' from jsonb_array_elements(coalesce(v_old, '[]')) x where lower(x ->> 'name') = lower(trim(n)) limit 1), 'NE'));
    end loop;
    v_new := private.clean_report_skills(v_new);
    insert into public.report_card_lines (report_card_id, subject_id, level, comment, position, updated_by, skills)
    values (r.id, p_subject, 'NE', '',
            coalesce((select max(position) + 1 from public.report_card_lines where report_card_id = r.id), 0), private.me(), v_new)
    on conflict (report_card_id, subject_id) do update set skills = excluded.skills, updated_by = excluded.updated_by;
    v_count := v_count + 1;
  end loop;
  return v_count;
end $$;

revoke all on function private.clean_report_skills(jsonb) from public, anon;
grant execute on function private.clean_report_skills(jsonb) to authenticated;
revoke all on function public.set_report_skills(uuid, text, jsonb), public.set_report_skill_names(uuid, smallint, smallint, text, text[]) from public, anon;
grant execute on function public.set_report_skills(uuid, text, jsonb), public.set_report_skill_names(uuid, smallint, smallint, text, text[]) to authenticated;
