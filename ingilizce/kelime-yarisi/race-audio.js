'use strict';

// The score is composed and synthesized locally so the race has no audio download.
class RaceAudio {
  constructor(control) {
    this.control = control;
    const Engine = window.AudioContext || window.webkitAudioContext;
    this.Engine = Engine;
    this.muted = false;
    if (!Engine) {
      this.control.disabled = true;
      this.control.textContent = 'Ses desteklenmiyor';
      return;
    }
    try { this.muted = localStorage.getItem('dm-race-muted') === '1'; } catch {}
    this.control.onclick = () => {
      this.muted = !this.muted;
      try { localStorage.setItem('dm-race-muted',this.muted ? '1' : '0'); } catch {}
      this.render();
      if (this.muted) this.stop();
      else {
        this.unlock();
        if (this.racing) this.start();
      }
    };
    this.render();
  }

  render() {
    this.control.textContent = this.muted ? 'Ses kapalı' : 'Ses açık';
    this.control.setAttribute('aria-pressed',String(!this.muted));
  }

  unlock() {
    if (this.muted || !this.Engine) return;
    try {
      this.context ||= new this.Engine();
      this.context.resume()?.catch(() => {});
    } catch {
      this.Engine = null;
      this.context = null;
      this.control.disabled = true;
      this.control.textContent = 'Ses kullanılamıyor';
    }
  }

  synth(target, {at, from, to = from, life, volume, type = 'sine', attack = .006}) {
    const osc = this.context.createOscillator();
    const envelope = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from,at);
    osc.frequency.exponentialRampToValueAtTime(to,at+life);
    envelope.gain.setValueAtTime(.001,at);
    envelope.gain.exponentialRampToValueAtTime(volume,at+attack);
    envelope.gain.exponentialRampToValueAtTime(.001,at+life);
    osc.connect(envelope).connect(target);
    osc.start(at);
    osc.stop(at+life);
  }

  noise(target, {at, frequency, life, volume, filterType}) {
    this.noiseBuffer ||= this.makeNoise();
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const envelope = this.context.createGain();
    source.buffer = this.noiseBuffer;
    filter.type = filterType;
    filter.frequency.value = frequency;
    envelope.gain.setValueAtTime(volume,at);
    envelope.gain.exponentialRampToValueAtTime(.001,at+life);
    source.connect(filter).connect(envelope).connect(target);
    source.start(at);
    source.stop(at+life);
  }

  makeNoise() {
    const buffer = this.context.createBuffer(1,Math.round(this.context.sampleRate*.5),this.context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i] = Math.random()*2-1;
    return buffer;
  }

  cue(from, to, life = .11) {
    if (this.muted || this.context?.state !== 'running') return;
    this.synth(this.context.destination,{at:this.context.currentTime,from,to,life,volume:.095,type:'triangle'});
  }

  crash(protectedHit) {
    if (this.muted || this.context?.state !== 'running') return;
    const at = this.context.currentTime;
    this.noise(this.context.destination,{at,frequency:protectedHit ? 2900 : 660,life:.21,volume:.11,filterType:'lowpass'});
    this.cue(protectedHit ? 740 : 115,protectedHit ? 410 : 38,.24);
    if (this.bus) {
      this.bus.gain.cancelScheduledValues(at);
      this.bus.gain.setTargetAtTime(.095,at,.017);
      this.bus.gain.setTargetAtTime(.28,at+.19,.09);
    }
  }

  start() {
    this.racing = true;
    if (this.muted || !this.context || this.timer) return;
    this.bus = this.context.createGain();
    this.bus.gain.value = .28;
    this.bus.connect(this.context.destination);
    this.noteTime = this.context.currentTime+.035;
    this.step = 0;
    this.schedule();
    this.timer = setInterval(() => this.schedule(),40);
  }

  end() {
    this.racing = false;
    this.stop();
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
    const bus = this.bus;
    if (!bus) return;
    const now = this.context.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime(0,now,.045);
    setTimeout(() => bus.disconnect(),220);
    this.bus = null;
  }

  schedule() {
    const now = this.context.currentTime;
    if (this.context.state !== 'running') return;
    if (this.noteTime < now) this.noteTime = now+.02;
    const hz = note => 440*Math.pow(2,(note-69)/12);
    const bass = [38,34,41,36];
    const riffs = [[62,65,69,72],[58,62,65,69],[65,69,72,74],[60,64,67,70]];
    while (this.noteTime < now+.15) {
      const at = this.noteTime;
      const beat = this.step%16;
      const bar = Math.floor(this.step/16)%4;
      if (beat%4===0 || beat===11) this.synth(this.bus,{at,from:131,to:43,life:.21,volume:.43,attack:.004});
      if (beat===4 || beat===12) this.noise(this.bus,{at,frequency:1650,life:.13,volume:.25,filterType:'bandpass'});
      if (beat%2===0 || (this.step>=64 && beat%4===3)) {
        this.noise(this.bus,{at,frequency:7200,life:beat%4===2 ? .10 : .043,volume:.095,filterType:'highpass'});
      }
      if ([0,3,6,8,10,14].includes(beat)) {
        const note = hz(bass[bar]+(beat===6 || beat===14 ? 12 : 0));
        this.synth(this.bus,{at,from:note,life:.19,volume:.21,type:'triangle'});
        this.synth(this.bus,{at,from:note*2,life:.10,volume:.065,type:'sawtooth'});
      }
      if ([1,5,9,13,15].includes(beat)) {
        const order = [0,2,1,3,2][[1,5,9,13,15].indexOf(beat)];
        const note = hz(riffs[bar][order]);
        this.synth(this.bus,{at,from:note,life:.16,volume:.095,type:'triangle',attack:.018});
        this.synth(this.bus,{at:at+.088,from:note,life:.10,volume:.029,type:'triangle',attack:.02});
      }
      this.noteTime += 60/(this.step>=320 ? 156 : 148)/4;
      this.step++;
    }
  }
}
