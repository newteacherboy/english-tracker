const effects = (() => {
  let enabled = true;
  let audio;
  let output;
  let hoofNoise;
  let nextHoof = 0;
  let hoofIndex = 0;
  const beatGaps = [.10,.085,.105,.33];

  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || !enabled) return;
    try {
      if (!audio) {
        audio = new Audio();
        output = audio.createGain();
        output.connect(audio.destination);
        hoofNoise = audio.createBuffer(1,Math.round(audio.sampleRate*.10),audio.sampleRate);
        const samples = hoofNoise.getChannelData(0);
        for (let i=0;i<samples.length;i++) {
          const damp = Math.exp(-6*i/samples.length);
          samples[i] = damp * ((Math.random()*2-1)*.59+Math.sin(i/audio.sampleRate*2*Math.PI*135)*.41);
        }
      }
      if (audio.state !== 'running' && audio.state !== 'closed') void audio.resume().catch(() => {});
    } catch {}
  }
  function tone(frequency,time,length,volume,shape='sine') {
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    oscillator.type = shape;
    oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(.0001,time);
    envelope.gain.exponentialRampToValueAtTime(volume,time+.014);
    envelope.gain.exponentialRampToValueAtTime(.0001,time+length);
    oscillator.connect(envelope).connect(output);
    oscillator.start(time);
    oscillator.stop(time+length+.025);
  }
  const jingles = {
    correct:[[587,.135],[784,.21]],
    wrong:[[330,.145],[220,.25]],
    win:[[523,.16],[659,.16],[784,.16],[1047,.4]],
    loss:[[392,.16],[313,.18],[247,.32]]
  };
  function play(kind, delay=0) {
    if (!enabled || audio?.state!=='running') return;
    const start = audio.currentTime+delay;
    jingles[kind].forEach(([frequency,length],index) => {
      tone(frequency,start+index*(kind==='correct'?.083:.11),length,.12,'triangle');
    });
  }
  function hoof() {
    if (!enabled || audio?.state!=='running' || audio.currentTime < nextHoof) return;
    const landing = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const level = audio.createGain();
    landing.buffer = hoofNoise;
    landing.playbackRate.value = .83+Math.random()*.28;
    filter.type = 'lowpass';
    filter.frequency.value = 420+Math.random()*440;
    level.gain.value = hoofIndex===0?.17:.12;
    landing.connect(filter).connect(level).connect(output);
    landing.start();
    nextHoof = audio.currentTime+beatGaps[hoofIndex];
    hoofIndex = (hoofIndex+1)%beatGaps.length;
  }
  function set(value) {
    enabled = value;
    if (output) output.gain.setTargetAtTime(value?1:0,audio.currentTime,.018);
    if (value) unlock();
  }
  return {get enabled(){return enabled;},unlock,hoof,play,set};
})();
