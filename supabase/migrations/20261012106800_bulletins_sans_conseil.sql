-- Bulletins sans conseil de classe : un professeur de la classe peut les préparer (et retirer ceux qui ne dépendent
-- pas d'un conseil) ; le professeur principal rédige l'appréciation générale.

create or replace function private.is_head_of_student(p_student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.classes c
     where private.in_class(p_student, c.id)
       and (c.teacher_id = private.me()
            or exists (select 1 from public.teachings t where t.class_id = c.id and t.teacher_id = private.me() and t.is_head_teacher)))
$$;
revoke all on function private.is_head_of_student(uuid) from public, anon;
grant execute on function private.is_head_of_student(uuid) to authenticated;

create or replace function public.prepare_report_card_set(p_class uuid, p_term smallint, p_seq smallint, p_label text, p_publish_on date)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_c public.classes; v_year text; v_count integer; v_label text := nullif(left(trim(coalesce(p_label, '')), 80), '');
begin
  if private.me() is null or not (private.my_kind() in ('direction', 'secretariat') or (private.my_kind() = 'prof' and private.teaches_class(p_class))) then
    raise exception 'Seuls la direction, le secrétariat et les professeurs de la classe préparent les bulletins.' using errcode = '42501';
  end if;
  select * into v_c from public.classes where id = p_class;
  if v_c.id is null or v_c.school_id is distinct from private.my_school() then raise exception 'Classe introuvable' using errcode = '42501'; end if;
  if p_term not between 1 and 3 then raise exception 'Trimestre invalide.'; end if;
  if coalesce(p_seq, 1) not between 1 and 6 then raise exception '6 bulletins au plus par trimestre.'; end if;
  if p_publish_on is null then raise exception 'Indiquez une date de publication.'; end if;
  select regexp_replace(year_label, '^\D*', '') into v_year from public.schools where id = v_c.school_id;
  insert into public.report_cards (student_id, school_year, term, seq, label, class_name, head_teacher, publish_on)
  select s.profile_id, v_year, p_term, coalesce(p_seq, 1), v_label, mc.name, (
           select p.display_name from public.profiles p
           where p.id = coalesce(mc.teacher_id, (select t.teacher_id from public.teachings t where t.class_id = mc.id and t.is_head_teacher limit 1))),
         p_publish_on
  from public.students s join public.classes mc on mc.id = s.class_id
  where private.in_class(s.profile_id, p_class)
  on conflict (student_id, school_year, term, seq) do update set publish_on = excluded.publish_on, label = coalesce(excluded.label, public.report_cards.label);
  get diagnostics v_count = row_count;
  return v_count;
end $$;

create or replace function public.delete_report_cards(p_class uuid, p_term smallint, p_seq smallint)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_c public.classes; v_year text; v_count integer; v_admin boolean := private.my_kind() in ('direction', 'secretariat');
begin
  if private.me() is null or not (v_admin or (private.my_kind() = 'prof' and private.teaches_class(p_class))) then
    raise exception 'Seuls la direction, le secrétariat et les professeurs de la classe suppriment des bulletins.' using errcode = '42501';
  end if;
  select * into v_c from public.classes where id = p_class;
  if v_c.id is null or v_c.school_id is distinct from private.my_school() then raise exception 'Classe introuvable' using errcode = '42501'; end if;
  select regexp_replace(year_label, '^\D*', '') into v_year from public.schools where id = v_c.school_id;
  if not v_admin and exists (select 1 from public.report_cards rc
       where rc.school_year = v_year and rc.term = p_term and rc.seq = coalesce(p_seq, 1)
         and private.in_class(rc.student_id, p_class) and rc.council_id is not null) then
    raise exception 'Ces bulletins dépendent d''un conseil de classe : seule l''administration peut les supprimer.';
  end if;
  delete from public.report_cards rc
   where rc.school_year = v_year and rc.term = p_term and rc.seq = coalesce(p_seq, 1) and private.in_class(rc.student_id, p_class);
  get diagnostics v_count = row_count;
  return v_count;
end $$;

create or replace function public.set_report_council(p_report_card uuid, p_mention text, p_text text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_rc public.report_cards; v_cc public.class_councils; v_mention text := nullif(trim(coalesce(p_mention, '')), '');
begin
  select * into v_rc from public.report_cards where id = p_report_card;
  select * into v_cc from public.class_councils where id = v_rc.council_id;
  if v_rc.id is null or private.me() is null or not (
       (private.my_kind() = 'direction' and coalesce(private.can_see_student(v_rc.student_id), false))
       or (v_cc.id is not null and v_cc.head_teacher_id = private.me())
       -- Sans conseil : le professeur principal de la classe rédige l'appréciation générale.
       or (v_cc.id is null and private.my_kind() = 'prof' and private.is_head_of_student(v_rc.student_id))) then
    raise exception 'Seuls la direction et le professeur principal rédigent l''appréciation générale.' using errcode = '42501';
  end if;
  if v_cc.id is not null and v_cc.status = 'cloture' then raise exception 'Le conseil est clôturé.'; end if;
  if v_cc.id is not null and v_cc.status = 'preparation' and private.my_kind() <> 'direction' then
    raise exception 'L''avis se rédige pendant le conseil.';
  end if;
  if v_mention is not null and v_mention not in ('Félicitations', 'Compliments', 'Encouragements',
       'Avertissement travail', 'Avertissement assiduité', 'Avertissement comportement') then
    raise exception 'Mention inconnue.';
  end if;
  update public.report_cards set council_mention = v_mention, council_text = nullif(trim(coalesce(p_text, '')), '')
   where id = p_report_card;
end $$;

-- Classe sans professeur principal désigné : chacun de ses professeurs rédige l'appréciation générale.
create or replace function private.is_head_of_student(p_student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.classes c
     where private.in_class(p_student, c.id)
       and (c.teacher_id = private.me()
            or exists (select 1 from public.teachings t where t.class_id = c.id and t.teacher_id = private.me() and t.is_head_teacher)
            or (c.teacher_id is null
                and not exists (select 1 from public.teachings t where t.class_id = c.id and t.is_head_teacher)
                and private.teaches_class(c.id))))
$$;
