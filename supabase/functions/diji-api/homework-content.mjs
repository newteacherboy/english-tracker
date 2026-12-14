import './learning-dialogues.js';
import { assignmentBelongs } from './assignment-completion.mjs';

const bank = globalThis.DMLearningDialogues;
const storyKind = entry => entry.type === 'story' ? 'hikaye' : 'diyalog';
export const storyById = id => bank.find(entry => entry.id === id);

import {worksheetAssignment} from './worksheet-homework.mjs';
export function contentAssignment(b) {
  const {kind,level,category,topic,storyId}=b;
  if(kind==='worksheet')return worksheetAssignment(b);
  if (kind === 'ders') {
    const name = String(topic || '').trim();
    if (!['A1', 'A2', 'B1', 'B2'].includes(level)
      || !['grammar', 'vocab', 'comm', 'pron'].includes(category)
      || !name || name.length > 160) return null;
    return { kind: 'ders', title: name, payload: { seviye: level, kategori: category, konu: name } };
  }
  if (kind !== 'hikaye' && kind !== 'diyalog') return null;
  const entry = storyById(storyId);
  if (!entry || storyKind(entry) !== kind) return null;
  // The assignments table stores all study content under its existing lesson kind.
  const label = kind === 'hikaye' ? 'Hikâye' : 'Diyalog';
  return { kind: 'ders', title: label + ' · ' + entry.title, payload: { contentType: kind, storyId: entry.id } };
}

export function assignmentKind({ kind, payload }) {
  return kind === 'ders' ? payload?.contentType || kind : kind;
}

export function publicAssignmentPayload(payload) {
  if (!payload || !('assignedStudentIds' in payload)) return payload;
  const {assignedStudentIds, ...content} = payload;
  return content;
}

export async function studentAssignments(db, student, getAdminIds, assignmentId) {
  const classNo = Number(student.class_no);
  if (!classNo) return [];
  const adminIds = await getAdminIds();
  const teacherIds = [...new Set([student.teacher_id, ...adminIds].filter(Boolean))];
  const teacherScope = ['teacher_id.is.null', ...teacherIds.map(id => 'teacher_id.eq.' + id)];
  const assignments = [];
  for (let offset = 0; assignments.length < 60; offset += 60) {
    const query = db.from('assignments')
      .select('id,kind,title,payload,due_date,note,created_at,class_no,branch,teacher_id')
      .eq('active', true).eq('class_no', classNo).or(teacherScope.join(','))
      .order('created_at', {ascending: false}).order('id', {ascending: false});
    const {data, error} = await (assignmentId ? query.eq('id',assignmentId) : query.range(offset, offset + 59));
    if (error) throw error;
    assignments.push(...(data || []).filter(assignment => assignmentBelongs(assignment, student, adminIds)));
    if (!data || data.length < 60) break;
  }
  assignments.length = Math.min(assignments.length, 60);
  if (!assignments.length) return [];
  const status = await db.from('assignment_status').select('assignment_id,stars,score,done_at')
    .eq('student_id', student.id).in('assignment_id', assignments.map(assignment => assignment.id));
  if (status.error) throw status.error;
  const completed = new Map((status.data || []).map(row => [row.assignment_id, row]));
  return assignments.map(assignment => ({assignment, completion: completed.get(assignment.id)}));
}

export const practiceDay = now => new Date(now + 10800000).toISOString().slice(0, 10);
export const dialoguePracticeKey = (storyId, date) => 'practice_dialogue:' + storyId + ':' + date;

export async function storyAssignmentCompleted(db, studentId, assignment, now = Date.now()) {
  const entry = storyById(assignment.payload?.storyId);
  if (!entry || storyKind(entry) !== assignmentKind(assignment)) return false;
  const { data, error } = await db.from('extra_data').select('value').eq('student_id', studentId)
    .eq('key_name', dialoguePracticeKey(entry.id, practiceDay(now))).maybeSingle();
  if (error) throw error;
  let state = data?.value;
  if (typeof state === 'string') {
    try { state = JSON.parse(state); } catch { return false; }
  }
  return Number.isInteger(state?.cursor) && state.cursor >= entry.questions.length;
}
