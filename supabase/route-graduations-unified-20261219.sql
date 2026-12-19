-- Preserve all existing award rows and their service-role-only access.
begin;
set local lock_timeout = '5s';
alter table public.dm_route_graduations
 drop constraint dm_route_graduations_check,
 drop constraint dm_route_graduations_route_check,
 add constraint dm_route_graduations_route_check check (route in ('school','learning','unified','region')),
 add constraint dm_route_graduations_check check (
 (route='school' and level in ('1','2','3','4','5','6','7','8')) or
 (route='learning' and level in ('A1','A2','B1','B2')) or
 (route='unified' and level in ('10','50','100','250','500','1000','all')) or
 (route='region' and level = any(array['1','2','3','4','5','6','7','8','9','10','11','12','13','14','15','16','17','18','19','20','21','22','23','24','25','26','27','28','29','30'])));
commit;
