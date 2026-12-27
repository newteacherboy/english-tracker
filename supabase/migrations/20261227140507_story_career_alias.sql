create or replace function dm_private.story_cards(tok text,u uuid) returns table(k int,title text,stamp timestamptz)
language plpgsql set search_path='' as $$
declare
 f jsonb:=public.dm_museum_v1(tok,'[]'::jsonb);
 y jsonb; xp bigint; lv int; d date:=(now() at time zone 'Europe/Istanbul')::date;
 today timestamptz:=d::timestamp at time zone 'Europe/Istanbul';
 wk timestamptz:=date_trunc('week',d::timestamp) at time zone 'Europe/Istanbul';
 r record; a record; b record; c record; l record; t record; h record; j record;
 chain int; best int; badges int; words text; pp int; games jsonb;lasts jsonb; landed int;
begin
 select value::jsonb into y from public.extra_data where student_id=u and key_name='yo';
 xp:=case when y->>'totalXp' ~ '^[0-9]{1,14}$' then (y->>'totalXp')::bigint else 0 end;
 lv:=public.dm_student_level(xp);
 badges:=case when jsonb_typeof(y#>'{dmWorldBadges,ids}')='array' then jsonb_array_length(y#>'{dmWorldBadges,ids}') else 0 end;
 select count(*) n,count(*) filter(where created_at>=today) daily,count(*) filter(where created_at>=wk) weekly,max(created_at) dt,
 max(dm_private.unified_island_position(regexp_replace(reward_key,'^papi-story-','')::int)) filter(where reward_key ~ '^(papi-story-)?[0-9]{1,7}$') pos
 into r from public.dm_progress_rewards where student_id=u and kind='stop';
 select count(*) filter(where mistakes=0 and n>=10) perfect,max(dt) filter(where mistakes=0 and n>=10) dt into a
 from (select run_id,count(*) n,count(*) filter(where not correct) mistakes,max(created_at) dt from public.dm_parkur_question_ledger where student_id=u and answered group by run_id) z;
 select count(*) filter(where kind='words' and created_at>=today) daily,max(created_at) filter(where kind='words') dt into b from dm_private.museum_learning_v1 where student_id=u;
 select string_agg(item,' · ' order by created_at desc) into words from (select item,created_at from dm_private.museum_learning_v1 m
 where student_id=u and kind='words' and created_at>=today and length(item)<=16 and exists(select from public.word_bank w where w.active and lower(w.english)=m.item) order by created_at desc limit 5) v;
 select coalesce(sum(correct_count),0) corrects,sum(correct_count) filter(where game_key='dikte') dict,
 round(100.0*sum(correct_count) filter(where created_at>=wk)/nullif(sum(correct_count+wrong_count) filter(where created_at>=wk),0)) pct,max(created_at) dt into c from public.game_scores where student_id=u;
 with dates as (select distinct split_part(key_name,':',2)::date as day from public.extra_data where student_id=u and key_name ~ '^(member_login|energy_daily|streak_shield):[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
 series as (select day,day-row_number() over(order by day)::int grp from dates where day<=d)
 select max(n) filter(where lastday=d),max(n) into chain,best from (select count(*) n,max(day) lastday from series group by grp) z;
 select max(awarded_at) filter(where rank_no=1 and league='yerel') localwin,max(awarded_at) filter(where rank_no=1 and league='super') superwin,
 max(awarded_at) filter(where rank_no=1 and league='sampiyon') champwin,min(rank_no) place,max(awarded_at) dt,max(wr.xp) high into l from public.dm_weekly_results wr where student_id=u and wr.xp>0;
 select count(*) total,count(*) filter(where win) wins,max(finished_at) filter(where win) dt,
 max(finished_at) filter(where win and kind='live') livewin,max(finished_at) filter(where win and mode='kafa') headwin,
 max(finished_at) filter(where win and mode='race') racewin,max(finished_at) filter(where win and mode='snow') snowwin,
 max(finished_at) filter(where win and mode='gallop') gallopwin,max(finished_at) filter(where win and mode='fish') fishwin into t
 from (select *,outcome=case when host_id=u then 'host' else 'guest' end win from public.dm_live_duels where (host_id=u or guest_id=u) and status='finished') z;
 select jsonb_object_agg(game_key,n),jsonb_object_agg(game_key,dt) into games,lasts from
 (select game_key,count(*) n,max(created_at) dt from public.dm_game_reward_runs where student_id=u group by game_key) z;
 select sum(points) pts,max(created_at) dt,sum(points) filter(where created_at>=wk) weekly into h from dm_private.team_scores where student_id=u;
 select count(*) n,max(created_at) dt,min(created_at) firstday from dm_private.papi_island_prizes where student_id=u into j;
 select count(*) into pp from dm_private.legend_awards where student_id=u;
 select count(*) into landed from public.dm_route_graduations where student_id=u;
 return query select v.id,v.msg,v.ts from (values
 (1,format('%s. durağı tamamladım!',r.pos),r.dt,r.pos>0),
 (2,'İlk parkur ödülümü kazandım!',j.firstday,j.n>0),
 (3,format('Parkurda %s adım attım!',r.n),r.dt,r.n>0),
 (4,format('Bugün %s durak tamamladım!',r.daily),r.dt,r.daily>0),
 (5,format('Bu hafta %s durak tamamladım!',r.weekly),r.dt,r.weekly>0),
 (6,'10 parkur sorusunda hiç hata yapmadım!',a.dt,a.perfect>0),
 (7,format('%s kusursuz parkur turu!',a.perfect),a.dt,a.perfect>=5),
 (8,'Parkur mezuniyet belgemi aldım!',(select max(issued_at) from public.dm_route_graduations where student_id=u),landed>0),
 (9,'1.000 durağı geride bıraktım!',r.dt,r.n>=1000),
 (10,'Pes etmedim, tekrar deneyip başardım!',null,(f->>'again')::int>0),
 (11,format('%s farklı ifadeye doğru cevap verdim!',f->>'words'),b.dt,(f->>'words')::int>0),
 (12,format('Bugün %s yeni ifade öğrendim!',b.daily),b.dt,b.daily>0),
 (13,'Bugünün kelimeleri • '||words,b.dt,words is not null),
 (14,format('Oyunlarda %s doğru cevap!',c.corrects),c.dt,c.corrects>0),
 (15,format('%s kusursuz oyun!',f->>'perfect'),null,(f->>'perfect')::int>0),
 (16,format('Bu hafta oyunlarda %%%s doğruluk!',c.pct),c.dt,c.pct between 1 and 100),
 (17,format('Dinlemede %s doğru cevap!',f->>'listen'),null,(f->>'listen')::int>0),
 (18,format('Diktede %s doğru cevap!',c.dict),null,c.dict>0),
 (19,format('%s konuşma alıştırmasını başardım!',f->>'speak'),null,(f->>'speak')::int>0),
 (20,format('%s hatamı düzelttim!',f->>'fixed'),null,(f->>'fixed')::int>0),
 (21,'3 gün üst üste çalıştım!',null,best>=3),
 (22,'7 günlük seri!',null,best>=7),
 (23,'İki haftalık azim!',null,best>=14),
 (24,'30 günlük seriyi tamamladım!',null,best>=30),
 (25,'100 günlük seri!',null,best>=100),
 (26,format('%s günlük serim devam ediyor!',chain),today,chain>0),
 (27,format('En uzun serim %s gün!',best),null,best>1),
 (28,'Bugünün üç görevini tamamladım!',today,exists(select from public.feed_events where student_id=u and event_type='daily_complete' and created_at>=today)),
 (29,'Haftalık hedefimi tamamladım!',(select max(created_at) from public.dm_progress_rewards where student_id=u and kind='weekly_target'),exists(select from public.dm_progress_rewards where student_id=u and kind='weekly_target')),
 (30,'Arkadaşımla seri yaptım!',null,exists(select from public.dm_friend_streak_days m join public.dm_friend_streak_days n using(streak_id,day) where m.student_id=u and n.student_id<>u)),
 (31,format('%s. seviyeye ulaştım!',lv),(select max(created_at) from public.feed_events where student_id=u and event_type='student_level_up'),lv>1),
 (32,'5. seviyeye ulaştım!',null,lv>=5),(33,'10. seviyeye ulaştım!',null,lv>=10),
 (34,'20. seviyeye ulaştım!',null,lv>=20),(35,'30. seviyeye ulaştım!',null,lv>=30),
 (36,'40. seviyeye ulaştım!',null,lv>=40),
 (37,'Diji-Medu Efsaneleri arasındayım!',(select max(granted_at) from dm_private.legend_awards where student_id=u),pp>0),
 (38,'Efsanevi taç benim!',null,exists(select from dm_private.legend_awards where student_id=u and lvl=40)),
 (39,format('40. seviyeden sonra %s seviye daha!',lv-40),null,lv>40),
 (40,format('Toplam %s XP kazandım!',xp),null,xp>0),
 (41,'Yerel Lig şampiyonuyum!',l.localwin,l.localwin is not null),
 (42,'Süper Lig’e yükseldim!',null,exists(select from public.feed_events where student_id=u and event_type='league_promotion' and payload->>'league'='super')),
 (43,'Süper Lig şampiyonuyum!',l.superwin,l.superwin is not null),
 (44,'Şampiyonlar Ligi’ne yükseldim!',null,exists(select from public.feed_events where student_id=u and event_type='league_promotion' and payload->>'league'='sampiyon')),
 (45,'Şampiyonlar Ligi’nin zirvesindeyim!',l.champwin,l.champwin is not null),
 (46,'Haftayı ilk üçte bitirdim!',null,l.place<=3),
 (47,'Haftayı ilk sekizde bitirdim!',null,l.place<=8),
 (48,'Lig sıralamasında yükseldim!',(select max(created_at) from public.feed_events where student_id=u and event_type='rank_up'),exists(select from public.feed_events where student_id=u and event_type='rank_up')),
 (49,format('En iyi haftamda %s XP!',l.high),null,l.high>0),
 (50,'Haftanın birincisi oldum!',null,l.place=1),
 (51,'İlk düello zaferimi kazandım!',null,(f->>'wins')::int>0),
 (52,format('Toplam %s düello kazandım!',f->>'wins'),t.dt,(f->>'wins')::int>0),
 (53,format('Üst üste %s düello kazandım!',f->>'run'),null,(f->>'run')::int>=2),
 (54,'Rakibime puan vermedim!',null,exists(select from public.dm_virtual_duel_runs where student_id=u and completed_at is not null and bot_score=0 and won)),
 (55,'Balıkçı düellosunu kazandım!',t.fishwin,t.fishwin is not null),
 (56,'Canlı düellonun galibiyim!',t.livewin,t.livewin is not null),
 (57,'Sapan Düellosu’nda zafer!',null,exists(select from dm_private.sapan_matches where state='finished' and ((host_id=u and host_score>guest_score) or (guest_id=u and guest_score>host_score)))),
 (58,'Papi Kafa Kupası düellosunu kazandım!',t.headwin,t.headwin is not null),
 (59,'Cümle Yarışı’nı kazandım!',t.racewin,t.racewin is not null),
 (60,format('Düellolarda %%%s galibiyet!',round(100.0*t.wins/nullif(t.total,0))),null,t.wins>0),
 (61,format('Kelime Golü’nde %s gol attım!',(select total_goals from public.dm_goal3d_progress where student_id=u)),null,exists(select from public.dm_goal3d_progress where student_id=u and total_goals>0)),
 (62,'Papi Kafa Kupası’nda ödül kazandım!',(lasts->>'kafa')::timestamptz,games?'kafa'),
 (63,'Papi Hazine Avı’nda yıldız topladım!',null,exists(select from public.papi_treasure_progress where user_id::text=u::text and total_stars>0)),
 (64,'Papi Balıkçı’da ödülü yakaladım!',(lasts->>'balikci')::timestamptz,games?'balikci'),
 (65,'Vinç Operatörü’nde ödül kazandım!',(lasts->>'vinc')::timestamptz,games?'vinc'),
 (66,'Dalga Sörfü’nde ödül kazandım!',(lasts->>'dalga-sorfu')::timestamptz,games?'dalga-sorfu'),
 (67,'Sapan Fırtınası’nda ödül kazandım!',(lasts->>'sapan-firtinasi')::timestamptz,games?'sapan-firtinasi'),
 (68,'Kartopu Düellosu’nu kazandım!',t.snowwin,t.snowwin is not null),
 (69,'Dörtnala yarışını kazandım!',t.gallopwin,t.gallopwin is not null),
 (70,'Kale Kuşatması’nda ilerledim!',null,exists(select from public.dm_kusatma where student_id=u and stage>1)),
 (71,'Efsane Okçu turumu tamamladım!',null,exists(select from dm_private.okcu_runs where student_id=u and receipt is not null)),
 (72,'Rush Express’te ödül kazandım!',(lasts->>'rush')::timestamptz,games?'rush'),
 (73,'Kristal Kalesi’nde ödül kazandım!',(lasts->>'kristal')::timestamptz,games?'kristal'),
 (74,'Kristal Madeni’nde ödül buldum!',(lasts->>'maden')::timestamptz,games?'maden'),
 (75,'Zirveden Kaçış’ta ödül kazandım!',(lasts->>'zirve')::timestamptz,games?'zirve'),
 (76,'Efsane Kartları’nda ödül kazandım!',(lasts->>'efsane')::timestamptz,games?'efsane'),
 (77,'Yeni kart destesi açtım!',null,exists(select from dm_private.efsane_profiles where student_id=u and cardinality(owned_decks)>1)),
 (78,'Futbol kariyerimde maç kazandım!',(select max(created) from dm_private.football_match fm where fm.a=u and kind='career' and ended and winner=1),exists(select from dm_private.football_match fm where fm.a=u and kind='career' and ended and winner=1)),
 (79,'Kariyer maçında 15’te 15!',null,exists(select from dm_private.football_match fm where fm.a=u and kind='career' and ended and correct[1]=15)),
 (80,'Papi Farm’da çiftliğimi geliştiriyorum!',(select updated_at from public.dm_papi_farms where student_id=u),exists(select from public.dm_papi_farms where student_id=u and revision>1)),
 (81,'Yeni bir karakter kazandım!',null,exists(select from public.feed_events where student_id=u and event_type='character_earned')),
 (82,'Papi sürprizi kazandım!',null,exists(select from dm_private.papi_island_prizes where student_id=u and prize like 'papi-%')),
 (83,'Efsane ödülümü seçtim!',null,exists(select from dm_private.legend_choice where student_id=u)),
 (84,format('Koleksiyonumda %s efsane ödülü!',pp),null,pp>0),
 (85,'Papizzle’da ödül kazandım!',(lasts->>'premiumpapizzle')::timestamptz,games?'premiumpapizzle'),
 (86,'Karakterimin tarzını değiştirdim!',null,coalesce(y#>>'{karakter,s,bas}','')<>''),
 (87,'Yeni bir kıyafet veya aksesuar aldım!',null,exists(select from public.feed_events where student_id=u and event_type='item_earned')),
 (88,'Seviye sandığımı açtım!',(select max(created_at) from public.dm_progress_rewards where student_id=u and kind='chest'),exists(select from public.dm_progress_rewards where student_id=u and kind='chest')),
 (89,format('Parkurda %s sürpriz ödül aldım!',j.n),j.dt,j.n>0),
 (90,'Aktif öğrenme sandığını açtım!',null,exists(select from public.dm_active_time where student_id=u and cardinality(claimed)>0)),
 (91,format('Takımıma %s puan kazandırdım!',h.pts),h.dt,h.pts>0),
 (92,'Şampiyon takımın kadrosundayım!',null,(f->>'team')::int>0),
 (93,'Takım arkadaşıma enerji verdim!',null,exists(select from dm_private.team_energy_gifts where sender_id=u)),
 (94,format('Bu hafta takımıma %s puan!',h.weekly),h.dt,h.weekly>0),
 (95,'Yeni bir rozet kazandım!',(select max(created_at) from public.feed_events where student_id=u and event_type='badge_earned'),badges>0),
 (96,format('Koleksiyonumda %s rozet var!',badges),null,badges>1),
 (97,'Başarı sertifikamı aldım!',null,landed>0 or pp>0),
 (98,format('Karnem • %s durak • %s doğru cevap',r.n,c.corrects),null,r.n+c.corrects>0),
 (99,format('Bu hafta • %s durak • %s takım puanı',r.weekly,coalesce(h.weekly,0)),null,r.weekly+coalesce(h.weekly,0)>0),
 (100,format('Papi profilim • Seviye %s • %s XP • %s rozet',lv,xp,badges),null,true)
 ) v(id,msg,ts,earned) where v.earned;
end $$;
