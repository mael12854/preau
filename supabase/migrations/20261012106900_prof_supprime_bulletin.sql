-- Supprimer le bulletin d'un élève : direction et secrétariat ; ou un professeur de sa classe, si le bulletin ne dépend pas d'un conseil.
create or replace function public.delete_report_card(p_report_card uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_rc public.report_cards; v_admin boolean := private.my_kind() in ('direction', 'secretariat');
begin
  select * into v_rc from public.report_cards where id = p_report_card;
  if private.me() is null or v_rc.id is null or not exists (
       select 1 from public.profiles p where p.id = v_rc.student_id and p.school_id = private.my_school()) then
    raise exception 'Bulletin introuvable' using errcode = '42501';
  end if;
  if not v_admin then
    if private.my_kind() <> 'prof' or not exists (
         select 1 from public.classes c where private.in_class(v_rc.student_id, c.id) and private.teaches_class(c.id)) then
      raise exception 'Seuls la direction, le secrétariat et les professeurs de l''élève suppriment des bulletins.' using errcode = '42501';
    end if;
    if v_rc.council_id is not null then
      raise exception 'Ce bulletin dépend d''un conseil de classe : seule l''administration peut le supprimer.';
    end if;
  end if;
  delete from public.report_cards where id = p_report_card;
end $$;
