// A short, mellow upward interval. One cue per reveal, even on multi-touch boards.
let answerAudio, quietUntil = 0;
export function playAnswerCue(){
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || document.hidden) return;
    if (!answerAudio || answerAudio.state === 'closed') {
      answerAudio = new Audio();
      quietUntil = 0;
    }
    const ctx = answerAudio;
    if (ctx.state !== 'running') ctx.resume().catch(()=>{});
    const start = ctx.currentTime;
    if (start < quietUntil) return;
    quietUntil = start + .26;
    for (const [hz,delay,peak] of [[392,0,.052],[523.25,.077,.044]]) {
      const t = start + delay;
      const voice = ctx.createOscillator();
      const gain = ctx.createGain();
      voice.type = 'sine';
      voice.frequency.value = hz;
      gain.gain.setValueAtTime(0,t);
      gain.gain.linearRampToValueAtTime(peak,t+.015);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.166);
      gain.gain.linearRampToValueAtTime(0,t+.175);
      voice.connect(gain).connect(ctx.destination);
      voice.onended = () => { voice.disconnect(); gain.disconnect(); };
      voice.start(t);
      voice.stop(t+.175);
    }
  } catch { /* The answer must still appear if audio is unavailable. */ }
}

