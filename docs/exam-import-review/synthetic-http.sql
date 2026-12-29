-- Disposable PostgreSQL CI only. Entirely invented fixtures, never production data.
-- HTTP setup for a disposable service container; NO production credentials or data.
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
-- Explicit grant only in the disposable CI service.
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM unnest(ARRAY['anon','authenticated','service_role']) r
 WHERE has_function_privilege(r,'public.dm_exam_import_review(text,text,text,text)','EXECUTE'))
 THEN RAISE EXCEPTION 'default RPC exposed'; END IF;
END $$;
GRANT EXECUTE ON FUNCTION public.dm_exam_import_review(text,text,text,text) TO anon,authenticated;

CREATE ROLE ci_authenticator NOINHERIT LOGIN PASSWORD 'ci_disposable_only';
GRANT anon TO ci_authenticator;
CREATE TABLE dm_private.ci_synthetic_files(program text PRIMARY KEY,file_text text NOT NULL);
REVOKE ALL ON dm_private.ci_synthetic_files FROM PUBLIC,anon,authenticated,service_role;
DO $$ DECLARE p text; base jsonb; candidate text; BEGIN
 FOREACH p IN ARRAY ARRAY['standard','cyd'] LOOP
 base:=jsonb_build_object('program',p,'revision','old','status','editorial-draft','term',1,'exam',2,'scenarios','{"5":{}}'::jsonb,'imageData',repeat('X',3100000),'imageSheet','{}'::jsonb,'groups',jsonb_build_array(jsonb_build_object('id',p||'-old','grade',5,'level','Orta')));
 INSERT INTO dm_private.exam_rich_practice(program,revision,enabled,bank) VALUES(p,'old',true,base);
 candidate:=(base||jsonb_build_object('revision','new','groups',(base->'groups')||jsonb_build_array(jsonb_build_object('id',p||'-easy','grade',5,'level','Kolay','syntheticPadding',repeat('A',CASE p WHEN 'standard' THEN 700000 ELSE 200000 END)),jsonb_build_object('id',p||'-hard','grade',5,'level','Zor','syntheticPadding',repeat('B',CASE p WHEN 'standard' THEN 700000 ELSE 200000 END)))))::text;
 INSERT INTO dm_private.ci_synthetic_files VALUES(p,candidate);
 INSERT INTO dm_private.exam_import_review(program,release_id,expected_sha256,expected_old_md5,expected_revision,expected_count,expires_at,enabled) VALUES(p,'00000000-0000-4000-8000-000000000036',encode(extensions.digest(convert_to(candidate,'UTF8'),'sha256'),'hex'),md5(base::text),'new',3,now()+interval '1 hour',true);
 END LOOP;
END $$;
COMMIT;
