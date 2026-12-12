-- Modifier un devoir qu'on a donné, même déjà passé : la date peut rester celle d'origine ; une nouvelle date doit être à venir.
create or replace function public.update_homework(p_id uuid, p_content text, p_due date, p_is_exam boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_today date := (now() at time zone 'Europe/Paris')::date; v_old date;
begin
  select due_on into v_old from public.homework where id = p_id and teacher_id = private.me();
  if v_old is null then
    raise exception 'Devoir introuvable' using errcode = '42501';
  end if;
  if coalesce(trim(p_content), '') = '' or length(p_content) > 2000 then
    raise exception 'Décrivez le travail (2 000 caractères au plus).';
  end if;
  if p_due is null or (p_due < v_today and p_due <> v_old) then raise exception 'Choisissez une date à venir.'; end if;
  update public.homework set content = trim(p_content), due_on = p_due, is_exam = coalesce(p_is_exam, false) where id = p_id;
end $$;
