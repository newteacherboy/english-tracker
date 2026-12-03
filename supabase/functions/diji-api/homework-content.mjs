import './learning-dialogues.js';

const bank = globalThis.DMLearningDialogues;
const storyKind = entry => entry.type === 'story' ? 'hikaye' : 'diyalog';
const storyById = id => bank.find(entry => entry.id === id);

export function contentAssignment({ kind, level, category, topic, storyId }) {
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
