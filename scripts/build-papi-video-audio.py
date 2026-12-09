"""Render the US English Papi recordings using FFmpeg with libflite and libmp3lame."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess, tempfile, array, json, io, wave, unicodedata

root=Path(__file__).resolve().parents[1]
data=json.loads((root/'supabase/functions/papi-chat/video-dialogues.json').read_text())
out=root/'ingilizce/papi-video'
shared=["Okay!", "Got it!", "Glad to hear it!", "I hope you feel better soon.", "Of course, water for you.", "One orange juice, coming up.", "I think I understand. Did you mean:", "Thanks for practising with me!"]
sr=24000
pad=b'\0' * (sr//5*2)

def audio_for(line):
    with tempfile.NamedTemporaryFile('w', encoding='ascii') as script:
        script.write(unicodedata.normalize('NFKD',line.replace('’',"'").replace('‘',"'").replace('“','"').replace('”','"').replace('–','-').replace('—',', ')).encode('ascii','ignore').decode())
        script.flush()
        pcm=subprocess.check_output(['ffmpeg','-v','error','-f','lavfi','-i',f'flite=textfile={script.name}:voice=slt','-ac','1','-ar',str(sr),'-f','s16le','-'])
    samples=array.array('h');samples.frombytes(pcm)
    used=[i for i,v in enumerate(samples) if abs(v)>34]
    assert used and len(samples)>sr//12,line
    start=max(0,used[0]-sr//40)
    end=min(len(samples),used[-1]+sr//12)
    return samples[start:end].tobytes()

ranges={}
for level in ['shared','A1','A2','B1','B2']:
    lines=shared if level=='shared' else list(dict.fromkeys(line for d in data if d['sv']==level for p in d['satirlar'] for line in (p['p'],p['ornek'])))
    assert len(lines)==8 if level=='shared' else len(lines)>35
    buf=io.BytesIO()
    with wave.open(buf,'wb') as wav, ThreadPoolExecutor(max_workers=5) as pool:
        wav.setparams((1,2,sr,0,'NONE','not compressed'))
        pos=0
        for line,pcm in zip(lines,pool.map(audio_for,lines)):
            duration=len(pcm)//2
            ranges.setdefault(line,[level,pos/sr,duration/sr])
            wav.writeframesraw(pcm+pad);pos+=duration+len(pad)//2
    subprocess.run(['ffmpeg','-v','error','-y','-f','wav','-i','-','-c:a','libmp3lame','-b:a','40k',str(out/f'papi-v1-{level}.mp3')],input=buf.getvalue(),check=True)
(out/'audio-index.js').write_text('/* Papi video-call voice recordings, hosted with the application. */\nwindow.DMPapiVideoAudio='+json.dumps(ranges,ensure_ascii=False,separators=(',',':'))+';\n')
print(len(ranges),'indexed clips')
