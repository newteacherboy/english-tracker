-- Veli paneli şimdilik tüm özellikleriyle ücretsiz: dm_home_start içindeki plan limitlerini kaldır.
create or replace function public.dm_home_start(p_id uuid, p_parent uuid, p_student uuid, p_kind text, p_feature text, p_deck jsonb, p_settings jsonb)
 returns jsonb
 language plpgsql
 set search_path to ''
as $function$
declare r public.dm_home_practice;
begin
 perform 1 from public.students where id=p_student and status='approved' and frozen_at is null for update;
 if not found then raise exception 'Öğrenci hesabı aktif değil.'; end if;
 if not exists(select 1 from public.dm_parent_links where parent_id=p_parent and student_id=p_student) then raise exception 'Çocuk bağlantısı gerekli.'; end if;
 select * into r from public.dm_home_practice where id=p_id;
 if found then
  if r.parent_id<>p_parent or r.student_id<>p_student then raise exception 'Çalışmaya erişim yok.'; end if;
  return to_jsonb(r);
 end if;
 if jsonb_array_length(p_deck)<1 or jsonb_array_length(p_deck)>15 then raise exception 'Soru sayısını kontrol et.'; end if;
 insert into public.dm_home_practice(id,parent_id,student_id,kind,feature,deck,settings)
 values(p_id,p_parent,p_student,p_kind,p_feature,p_deck,p_settings) returning * into r;
 return to_jsonb(r);
end $function$;
