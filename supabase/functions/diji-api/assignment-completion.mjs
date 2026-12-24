/* Teacher assignments that a server-verified lesson pass completes.
   The study screen records the result with dersTestSonucKaydet and no longer calls the old
   browser hook that used to mark lesson homework done, so the server does it (20 Oct 2026). */
const norm = v => String(v ?? '').trim().toLocaleLowerCase('tr');

/* Same ownership rule as odevlerim / odevTamamla: class, optional branch, own teacher or an admin's. */
export function assignmentBelongs(o, s, adminIds) {
  if((o.payload?.contentType==='worksheet'||o.payload?.lessonBook===true)&&(!o.teacher_id||o.teacher_id!==s.teacher_id))return false;
  if(o.payload?.contentType==='worksheet' && 'recipientIds' in o.payload &&
     (!Array.isArray(o.payload.recipientIds)||!o.payload.recipientIds.includes(String(s.id))))return false;
  if (Number(o.class_no) !== Number(s.class_no)) return false;
  if (o.teacher_id && o.teacher_id !== s.teacher_id && !adminIds.has(o.teacher_id)) return false;
  if ('assignedStudentIds' in (o.payload || {})) {
    return Array.isArray(o.payload.assignedStudentIds) && o.payload.assignedStudentIds.includes(String(s.id));
  }
  return !o.branch || norm(o.branch) === norm(s.branch);
}

export function lessonAssignmentMatches(o, level, category, topic) {
  const p = o?.payload || {};
  return o?.kind === 'ders' && String(p.konu || '') === String(topic)
    && (!p.seviye || String(p.seviye).toUpperCase() === String(level).toUpperCase())
    && (!p.kategori || String(p.kategori) === String(category));
}

/* Returns the ids that were marked done. Never throws: a failed homework mark must not
   undo or hide a lesson pass that is already saved. */
export async function completeLessonAssignments(db, s, level, category, topic, adminIds, score=null) {
  try {
    if (!s?.id || !Number(s.class_no)) return [];
    // Narrow the query before paging so other classes and historical tasks cannot hide a match.
    const data=[];
    for(let offset=0;;offset+=100){
      const scope=['teacher_id.is.null',...[...new Set([s.teacher_id,...adminIds].filter(Boolean))].map(id=>'teacher_id.eq.'+id)];
      const page = await db.from('assignments').select('id,kind,payload,class_no,branch,teacher_id')
        .eq('active', true).eq('kind', 'ders').eq('class_no', Number(s.class_no))
        .or(scope.join(',')).eq('payload->>konu',topic).order('id',{ascending:false}).range(offset,offset+99);
      if(page.error)return [];
      data.push(...(page.data||[]));
      if(!page.data||page.data.length<100)break;
    }
    const matched = (data || []).filter(o => assignmentBelongs(o, s, adminIds) && lessonAssignmentMatches(o, level, category, topic));
    const ids=matched.map(o=>o.id);
    if (!ids.length) return [];
    const { error: upsertError } = await db.from('assignment_status').upsert(
      matched.map(o => ({ assignment_id: o.id, student_id: s.id, score:o.payload?.lessonBook===true?score:null, stars: null })),
      { onConflict: 'assignment_id,student_id', ignoreDuplicates: true });
    return upsertError ? [] : ids;
  } catch { return []; }
}
