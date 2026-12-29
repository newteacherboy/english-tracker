-- REVIEW ONLY. Apply only to an approved isolated staging database.
-- No production data or package digests. No automatic release or manifest seed.
CREATE TABLE dm_private.exam_import_review (
 program text PRIMARY KEY CHECK (program IN ('standard','cyd')),
 release_id uuid NOT NULL,
 expected_sha256 text NOT NULL CHECK(expected_sha256 ~ '^[0-9a-f]{64}$'),
 expected_old_md5 text NOT NULL CHECK(expected_old_md5 ~ '^[0-9a-f]{32}$'),
 expected_revision text NOT NULL,
 expected_count int NOT NULL CHECK(expected_count BETWEEN 3 AND 3000),
 expires_at timestamptz NOT NULL,
 enabled boolean NOT NULL DEFAULT false,
 candidate jsonb,
 received_at timestamptz
);
CREATE TABLE dm_private.exam_import_archive (
 release_id uuid NOT NULL, program text NOT NULL,
 revision text NOT NULL, enabled boolean NOT NULL, bank jsonb NOT NULL,
 published_revision text NOT NULL, published_sha256 text NOT NULL CHECK(published_sha256 ~ '^[0-9a-f]{64}$'),
 saved_at timestamptz NOT NULL DEFAULT now(), restored_at timestamptz, PRIMARY KEY(release_id,program),
 CHECK(program IN ('standard','cyd'))
);
ALTER TABLE dm_private.exam_import_review ENABLE ROW LEVEL SECURITY;
ALTER TABLE dm_private.exam_import_archive ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON dm_private.exam_import_review,dm_private.exam_import_archive FROM PUBLIC,anon,authenticated,service_role;
-- Auth uses the original pilot and session gate. No teacher or browser can approve publication.
CREATE FUNCTION public.dm_exam_import_review(credential text, operation text, program_id text DEFAULT NULL, file_text text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; cfg dm_private.exam_import_review%ROWTYPE; cur dm_private.exam_rich_practice%ROWTYPE; b jsonb; middle jsonb;
BEGIN
 actor:=dm_private.studio_actor(credential);
 IF actor IS NULL OR NOT dm_private.studio_pilot_allowed(actor) THEN RETURN '{"ok":false,"error":"unauthorized"}'; END IF;
 IF operation='status' AND program_id IS NULL AND file_text IS NULL THEN
  RETURN jsonb_build_object('ok',true,'programs',coalesce((SELECT jsonb_agg(jsonb_build_object('program',program,'sha256',expected_sha256,'revision',expected_revision,'count',expected_count,'received',candidate IS NOT NULL) ORDER BY program) FROM dm_private.exam_import_review WHERE enabled AND expires_at>now()),'[]'::jsonb));
 END IF;
 IF operation IS DISTINCT FROM 'stage' OR program_id IS NULL OR program_id NOT IN ('standard','cyd') OR file_text IS NULL OR octet_length(file_text)>8000000 THEN RETURN '{"ok":false,"error":"invalid"}'; END IF;
 SELECT * INTO cfg FROM dm_private.exam_import_review WHERE program=program_id FOR UPDATE;
 IF NOT FOUND OR NOT cfg.enabled OR cfg.expires_at<=now() OR cfg.candidate IS NOT NULL THEN RETURN '{"ok":false,"error":"closed"}'; END IF;
 IF encode(extensions.digest(convert_to(file_text,'UTF8'),'sha256'),'hex')<>cfg.expected_sha256 THEN RETURN '{"ok":false,"error":"digest"}'; END IF;
 SELECT * INTO cur FROM dm_private.exam_rich_practice WHERE program=program_id;
 IF NOT FOUND OR NOT cur.enabled OR md5(cur.bank::text)<>cfg.expected_old_md5 THEN RETURN '{"ok":false,"error":"stale"}'; END IF;
 BEGIN b:=file_text::jsonb; EXCEPTION WHEN invalid_text_representation THEN RETURN '{"ok":false,"error":"invalid_json"}'; END;
 IF jsonb_typeof(b) IS DISTINCT FROM 'object' OR coalesce(b->>'program','standard')<>program_id OR b->>'revision' IS DISTINCT FROM cfg.expected_revision OR b->>'status' IS DISTINCT FROM 'editorial-draft' OR b->>'term' IS DISTINCT FROM '1' OR b->>'exam' IS DISTINCT FROM '2' OR jsonb_typeof(b->'groups') IS DISTINCT FROM 'array' OR jsonb_typeof(b->'scenarios') IS DISTINCT FROM 'object' OR b->'scenarios' IS DISTINCT FROM cur.bank->'scenarios' OR b->'imageData' IS DISTINCT FROM cur.bank->'imageData' OR b->'imageSheet' IS DISTINCT FROM cur.bank->'imageSheet' OR octet_length(b::text)>8000000 THEN RETURN '{"ok":false,"error":"shape"}'; END IF;
 IF jsonb_array_length(b->'groups')<>cfg.expected_count OR EXISTS(SELECT 1 FROM jsonb_array_elements(b->'groups') g WHERE g->>'id' IS NULL OR g->>'level' IS NULL OR g->>'level' NOT IN ('Kolay','Orta','Zor') OR g->>'grade' IS NULL OR (program_id='cyd' AND g->>'grade' NOT IN ('5','7'))) OR (SELECT count(DISTINCT g->>'id') FROM jsonb_array_elements(b->'groups') g)<>cfg.expected_count OR EXISTS(SELECT 1 FROM unnest(ARRAY['Kolay','Orta','Zor']) lv WHERE (SELECT count(*) FROM jsonb_array_elements(b->'groups') g WHERE g->>'level'=lv)*3<>cfg.expected_count) THEN RETURN '{"ok":false,"error":"groups"}'; END IF;
 IF program_id='cyd' AND ((b->'scenarios') ?| ARRAY['6','8'] OR jsonb_path_exists(b,'$."provincialProfiles".*."scenarios"?(exists (@."6") || exists (@."8"))')) THEN RETURN '{"ok":false,"error":"scope"}'; END IF;
 SELECT coalesce(jsonb_agg(g ORDER BY ord),'[]'::jsonb) INTO middle FROM jsonb_array_elements(b->'groups') WITH ORDINALITY AS x(g,ord) WHERE g->>'level'='Orta';
 IF middle IS DISTINCT FROM cur.bank->'groups' THEN RETURN '{"ok":false,"error":"middle_changed"}'; END IF;
 UPDATE dm_private.exam_import_review SET candidate=b,received_at=now() WHERE program=program_id;
 RETURN jsonb_build_object('ok',true,'staged',true,'program',program_id,'count',cfg.expected_count);
END $$;
REVOKE ALL ON FUNCTION public.dm_exam_import_review(text,text,text,text) FROM PUBLIC,anon,authenticated,service_role;
-- Closed by default: API execution is NOT granted. A separate, independently approved release step is required.
-- Publication is deliberately absent from the browser RPC. Operator procedure remains non-exposed and ungranted.
CREATE FUNCTION dm_private.exam_import_activate(requested_release uuid) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN
 PERFORM 1 FROM dm_private.exam_import_review ORDER BY program FOR UPDATE;
 PERFORM 1 FROM dm_private.exam_rich_practice ORDER BY program FOR UPDATE;
 IF (SELECT count(*) FROM dm_private.exam_import_review WHERE release_id=requested_release AND enabled AND expires_at>now() AND candidate IS NOT NULL)<>2 OR (SELECT count(*) FROM dm_private.exam_rich_practice r JOIN dm_private.exam_import_review c USING(program) WHERE c.release_id=requested_release AND r.enabled AND md5(r.bank::text)=c.expected_old_md5)<>2 THEN RAISE EXCEPTION 'Release unavailable or stale'; END IF;
 INSERT INTO dm_private.exam_import_archive(release_id,program,revision,enabled,bank,published_revision,published_sha256)
 SELECT requested_release,r.program,r.revision,r.enabled,r.bank,c.expected_revision,encode(extensions.digest(convert_to(c.candidate::text,'UTF8'),'sha256'),'hex')
 FROM dm_private.exam_rich_practice r JOIN dm_private.exam_import_review c USING(program) WHERE c.release_id=requested_release;
 UPDATE dm_private.exam_rich_practice r SET bank=c.candidate,revision=c.expected_revision,updated_at=now() FROM dm_private.exam_import_review c WHERE r.program=c.program AND c.release_id=requested_release;
 UPDATE dm_private.exam_import_review SET enabled=false,candidate=NULL WHERE release_id=requested_release;
END $$;
REVOKE ALL ON FUNCTION dm_private.exam_import_activate(uuid) FROM PUBLIC,anon,authenticated,service_role;

-- Atomic restoration, owner-only. Never overwrite a subsequent release, disabled program, or changed bank.
CREATE FUNCTION dm_private.exam_import_restore(requested_release uuid) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN
 PERFORM 1 FROM dm_private.exam_import_review ORDER BY program FOR UPDATE;
 PERFORM 1 FROM dm_private.exam_rich_practice ORDER BY program FOR UPDATE;
 PERFORM 1 FROM dm_private.exam_import_archive WHERE release_id=requested_release ORDER BY program FOR UPDATE;
 IF EXISTS(SELECT 1 FROM dm_private.exam_import_review WHERE enabled OR candidate IS NOT NULL)
 OR (SELECT count(*) FROM dm_private.exam_import_archive WHERE release_id=requested_release AND restored_at IS NULL)<>2
 OR (SELECT count(*) FROM dm_private.exam_import_archive a JOIN dm_private.exam_rich_practice r USING(program)
     WHERE a.release_id=requested_release AND a.restored_at IS NULL AND r.enabled
       AND r.revision=a.published_revision
       AND encode(extensions.digest(convert_to(r.bank::text,'UTF8'),'sha256'),'hex')=a.published_sha256)<>2
 THEN RAISE EXCEPTION 'Restore unavailable or stale'; END IF;
 UPDATE dm_private.exam_rich_practice r SET bank=a.bank,revision=a.revision,enabled=a.enabled,updated_at=now()
 FROM dm_private.exam_import_archive a WHERE a.release_id=requested_release AND r.program=a.program;
 UPDATE dm_private.exam_import_archive SET restored_at=now() WHERE release_id=requested_release;
END $$;
REVOKE ALL ON FUNCTION dm_private.exam_import_restore(uuid) FROM PUBLIC,anon,authenticated,service_role;
