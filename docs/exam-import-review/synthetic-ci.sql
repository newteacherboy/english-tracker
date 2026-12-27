-- Disposable PostgreSQL CI only. Entirely invented fixtures, never production data.
-- Run with psql -X -v ON_ERROR_STOP=1 against a NEW, local test database.
BEGIN;
DO $$ BEGIN
 IF current_database() <> 'exam_import_ci' OR to_regnamespace('dm_private') IS NOT NULL
 THEN RAISE EXCEPTION 'Not a fresh synthetic CI database'; END IF;
END $$;
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN;
CREATE SCHEMA extensions;
CREATE EXTENSION pgcrypto WITH SCHEMA extensions;
CREATE SCHEMA dm_private;
REVOKE ALL ON SCHEMA dm_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE dm_private.exam_rich_practice(
 program text PRIMARY KEY,revision text NOT NULL,enabled boolean NOT NULL,bank jsonb NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE dm_private.exam_rich_practice ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON dm_private.exam_rich_practice FROM PUBLIC,anon,authenticated,service_role;
-- Test doubles: these are NOT the live login/session implementations.
CREATE FUNCTION dm_private.studio_actor(credential text) RETURNS uuid LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT CASE WHEN credential='synthetic-valid-00001' THEN '00000000-0000-4000-8000-000000000001'::uuid
 WHEN credential IN ('synthetic-other-00001','synthetic-admin-00001') THEN '00000000-0000-4000-8000-000000000002'::uuid
 ELSE NULL END
$$;
CREATE FUNCTION dm_private.studio_pilot_allowed(actor uuid) RETURNS boolean LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT actor='00000000-0000-4000-8000-000000000001'::uuid
$$;
REVOKE ALL ON FUNCTION dm_private.studio_actor(text),dm_private.studio_pilot_allowed(uuid) FROM PUBLIC,anon,authenticated,service_role;
\ir guarded-import.sql
-- Explicit grant ONLY inside rolled-back synthetic CI transaction.
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM unnest(ARRAY['anon','authenticated','service_role']) r
 WHERE has_function_privilege(r,'public.dm_exam_import_review(text,text,text,text)','EXECUTE'))
 THEN RAISE EXCEPTION 'default RPC exposed'; END IF;
END $$;
GRANT EXECUTE ON FUNCTION public.dm_exam_import_review(text,text,text,text) TO anon,authenticated;
DO $$ DECLARE p text; base jsonb; candidate text; BEGIN
 FOREACH p IN ARRAY ARRAY['standard','cyd'] LOOP
 base:=jsonb_build_object('program',p,'revision','old','status','editorial-draft','term',1,'exam',2,'scenarios','{"5":{}}'::jsonb,'imageData','SYNTHETIC','imageSheet','{}'::jsonb,'groups',jsonb_build_array(jsonb_build_object('id',p||'-old','grade',5,'level','Orta')));
 INSERT INTO dm_private.exam_rich_practice(program,revision,enabled,bank) VALUES (p,'old',true,base);
 candidate:=(base||jsonb_build_object('revision','new','groups',(base->'groups')||jsonb_build_array(jsonb_build_object('id',p||'-easy','grade',5,'level','Kolay'),jsonb_build_object('id',p||'-hard','grade',5,'level','Zor'))))::text;
 INSERT INTO dm_private.exam_import_review(program,release_id,expected_sha256,expected_old_md5,expected_revision,expected_count,expires_at,enabled) VALUES(p,'00000000-0000-4000-8000-000000000032',encode(extensions.digest(convert_to(candidate,'UTF8'),'sha256'),'hex'),md5(base::text),'new',3,now()+interval '1 hour',true);
 PERFORM set_config('exam_test.'||p,candidate,true);
 END LOOP;
END $$;
SET LOCAL ROLE anon;
DO $$ DECLARE r jsonb; tok text; p text; BEGIN
 FOREACH tok IN ARRAY ARRAY['synthetic-other-00001','synthetic-admin-00001','synthetic-expired-001','synthetic-student-001','synthetic-board-0001','synthetic-stale-0001'] LOOP
  IF public.dm_exam_import_review(tok,'status') IS DISTINCT FROM '{"ok":false,"error":"unauthorized"}'::jsonb THEN RAISE EXCEPTION 'auth denied test'; END IF;
 END LOOP;
 r:=public.dm_exam_import_review('synthetic-valid-00001','status');
 IF jsonb_array_length(r->'programs')<>2 THEN RAISE EXCEPTION 'status'; END IF;
 IF public.dm_exam_import_review('synthetic-valid-00001','stage','standard','{}') IS DISTINCT FROM '{"ok":false,"error":"digest"}'::jsonb THEN RAISE EXCEPTION 'tamper'; END IF;
 IF public.dm_exam_import_review('synthetic-valid-00001','activate') IS DISTINCT FROM '{"ok":false,"error":"invalid"}'::jsonb THEN RAISE EXCEPTION 'public activation'; END IF;
 FOREACH p IN ARRAY ARRAY['standard','cyd'] LOOP
 r:=public.dm_exam_import_review('synthetic-valid-00001','stage',p,current_setting('exam_test.'||p));
 IF NOT coalesce((r->>'ok')::boolean,false) OR NOT coalesce((r->>'staged')::boolean,false) THEN RAISE EXCEPTION 'stage failed %',r; END IF;
 IF public.dm_exam_import_review('synthetic-valid-00001','stage',p,current_setting('exam_test.'||p)) IS DISTINCT FROM '{"ok":false,"error":"closed"}'::jsonb THEN RAISE EXCEPTION 'repeat upload'; END IF;
 END LOOP;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF (SELECT count(*) FROM dm_private.exam_rich_practice WHERE revision='old')<>2 THEN RAISE EXCEPTION 'changed before release'; END IF;
 IF EXISTS(SELECT 1 FROM unnest(ARRAY['anon','authenticated','service_role']) r WHERE has_table_privilege(r,'dm_private.exam_import_review','SELECT') OR has_table_privilege(r,'dm_private.exam_import_archive','UPDATE') OR has_function_privilege(r,'dm_private.exam_import_activate(uuid)','EXECUTE') OR has_function_privilege(r,'dm_private.exam_import_restore(uuid)','EXECUTE')) THEN RAISE EXCEPTION 'privilege'; END IF;
 UPDATE dm_private.exam_rich_practice SET bank=bank||'{"changed":true}'::jsonb WHERE program='standard';
 BEGIN PERFORM dm_private.exam_import_activate('00000000-0000-4000-8000-000000000032'); RAISE EXCEPTION 'unexpected activation'; EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Release unavailable or stale' THEN RAISE; END IF; END;
 UPDATE dm_private.exam_rich_practice SET bank=bank-'changed' WHERE program='standard';
 PERFORM dm_private.exam_import_activate('00000000-0000-4000-8000-000000000032');
 IF (SELECT count(*) FROM dm_private.exam_rich_practice WHERE revision='new' AND jsonb_array_length(bank->'groups')=3)<>2 OR (SELECT count(*) FROM dm_private.exam_import_archive WHERE revision='old')<>2 OR EXISTS(SELECT FROM dm_private.exam_import_review WHERE enabled OR candidate IS NOT NULL) THEN RAISE EXCEPTION 'atomic activation or backup failed'; END IF;
END $$;
SET LOCAL ROLE anon;
DO $$ BEGIN IF public.dm_exam_import_review('synthetic-valid-00001','status') IS DISTINCT FROM '{"ok":true,"programs":[]}'::jsonb THEN RAISE EXCEPTION 'window left open'; END IF; END $$;
RESET ROLE;

DO $$ BEGIN
 UPDATE dm_private.exam_rich_practice SET bank=bank||'{"after_release":true}'::jsonb WHERE program='standard';
 BEGIN PERFORM dm_private.exam_import_restore('00000000-0000-4000-8000-000000000032'); RAISE EXCEPTION 'unexpected restore'; EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Restore unavailable or stale' THEN RAISE; END IF; END;
 IF (SELECT count(*) FROM dm_private.exam_rich_practice WHERE revision='new')<>2 THEN RAISE EXCEPTION 'restore partially changed live state'; END IF;
 UPDATE dm_private.exam_rich_practice SET bank=bank-'after_release' WHERE program='standard';
 UPDATE dm_private.exam_import_review SET enabled=true WHERE program='standard';
 BEGIN PERFORM dm_private.exam_import_restore('00000000-0000-4000-8000-000000000032'); RAISE EXCEPTION 'unexpected restore'; EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Restore unavailable or stale' THEN RAISE; END IF; END;
 UPDATE dm_private.exam_import_review SET enabled=false WHERE program='standard';
 PERFORM dm_private.exam_import_restore('00000000-0000-4000-8000-000000000032');
 IF (SELECT count(*) FROM dm_private.exam_rich_practice r JOIN dm_private.exam_import_archive a USING(program) WHERE r.bank=a.bank AND r.revision=a.revision AND r.enabled=a.enabled AND a.restored_at IS NOT NULL)<>2 THEN RAISE EXCEPTION 'restore mismatch'; END IF;
 BEGIN PERFORM dm_private.exam_import_restore('00000000-0000-4000-8000-000000000032'); RAISE EXCEPTION 'unexpected restore'; EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Restore unavailable or stale' THEN RAISE; END IF; END;
END $$;
SELECT 'PASS' AS review_import_synthetic;

ROLLBACK;
