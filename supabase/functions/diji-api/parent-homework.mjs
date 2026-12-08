import { assignmentBelongs } from './assignment-completion.mjs';
import { gradeStudyQuiz, studyTier } from './fair-study.mjs';
import { assignmentKind, storyById } from './homework-content.mjs';
import { lessonPayload } from './lesson-payload.mjs';

const array = value => {
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

function studyQuestion(question) {
  const type = question.tip === 'siralama' ? 'order' : 'choice';
  const options = question.tip === 'dogruyanlis' ? ['Doğru', 'Yanlış'] : array(question.secenekler).map(String);
  return {
    type,
    prompt: String(question.soru || 'Kelimeleri sırala ve cümleyi kur.'),
    hint: question.tr || '',
    ...(type === 'order' ? { parts: array(question.parcalar).map(String) } : { options }),
  };
}

const normalizedWord = value => String(value || '').normalize('NFKC').toLocaleLowerCase('en').replace(/[.,!?]+$/, '').trim();

function gradeStory(questions, answers) {
  const valid = questions.every((question, index) => !question.options || question.options.includes(answers[index]));
  if (!valid) return null;
  const correct = questions.filter((question, index) =>
    (question.answers || [question.answer]).some(value => normalizedWord(value) === normalizedWord(answers[index]))).length;
  return { correct, total: questions.length };
}

export async function parentHomework({ db, student, getAdminIds, hash, operation, body, json }) {
  const fail = (mesaj, status = 400) => json({ok:false,mesaj}, status);
  const id = Number(body.assignmentId);
  if (!Number.isSafeInteger(id) || id < 1) return fail('Ödevi tekrar seç.');
  const [result, adminIds] = await Promise.all([
    db.from('assignments').select('id,class_no,branch,teacher_id,kind,title,payload')
      .eq('id', id).eq('active', true).maybeSingle(),
    getAdminIds(),
  ]);
  if (result.error) throw result.error;
  const assignment = result.data;
  if (!assignment || !assignmentBelongs(assignment, student, adminIds)) return fail('Bu ödev artık öğrencinin listesinde değil.', 404);
  const kind = assignmentKind(assignment);
  const payload = assignment.payload || {};
  let questions, playable, content;
  if (kind === 'ders') {
    const lesson = await db.from('lesson_topics').select('content').eq('active', true)
      .eq('level', payload.seviye).eq('category', payload.kategori).eq('topic_name', payload.konu).maybeSingle();
    if (lesson.error) throw lesson.error;
    if (!lesson.data) return fail('Ödevin konu anlatımı artık bulunamıyor.', 404);
    const details = lessonPayload(lesson.data.content);
    questions = array(details.testJSON);
    playable = questions.map(studyQuestion);
    content = { explanation:details.anlatimHTML, examples:array(details.ornekler), level:payload.seviye };
  } else if (kind === 'hikaye' || kind === 'diyalog') {
    const story = storyById(payload.storyId);
    if (!story || (story.type === 'story' ? 'hikaye' : 'diyalog') !== kind) return fail('Ödevin metni artık bulunamıyor.', 404);
    questions = story.questions;
    playable = questions.map(question => ({
      type:question.options ? 'choice' : 'writing',
      prompt:question.prompt, skill:question.skill, options:question.options,
    }));
    content = { lines:story.lines, words:story.words, level:story.level };
  } else {
    return fail('Bu eski oyun ödevi veli panelinde çözülemiyor.', 422);
  }
  if (questions.length < 2 || questions.length > 40) return fail('Bu ödevin soruları henüz hazır değil.', 409);
  const version = await hash(JSON.stringify([id,kind,questions]));
  if (operation === 'parentHomeworkOpen') {
    return json({ok:true,homework:{id,title:assignment.title,kind,version,content,questions:playable}});
  }
  if (body.version !== version) return fail('Ödev güncellendi. Listeden yeniden aç.', 409);
  const answers = body.answers;
  if (!Array.isArray(answers) || answers.length !== questions.length || answers.some((answer,index) =>
    typeof answer !== 'string' || !answer.trim() || answer.length > 500 ||
    (playable[index].options && !playable[index].options.includes(answer)))) {
    return fail('Ödevin tüm sorularını yanıtla.');
  }
  const grade = kind === 'ders' ? gradeStudyQuiz(questions, answers) : gradeStory(questions, answers);
  if (!grade) return fail('Cevaplar doğrulanamadı.');
  const passed = kind !== 'ders' || studyTier(grade.correct, grade.total) > 0;
  if (passed) {
    const saved = await db.from('assignment_status').upsert({
      assignment_id:id,student_id:student.id,score:Math.round(100*grade.correct/grade.total),
    }, {onConflict:'assignment_id,student_id',ignoreDuplicates:true});
    if (saved.error) return fail('Ödev kaydedilemedi. Tekrar dene.', 503);
  }
  return json({ok:true,saved:passed,correct:grade.correct,total:grade.total});
}
