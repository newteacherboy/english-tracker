// Local teacher recordings only. No microphone request until the teacher explicitly starts.
async function examMp3(blob) {
  if (!blob.size || blob.size > 24000000)
    throw Error("Kayıt boş veya çok büyük.");
  const audio = new OfflineAudioContext(1, 1, 44100);
  const decoded = await audio.decodeAudioData(await blob.arrayBuffer());
  if (decoded.duration > 181) throw Error("En fazla üç dakika kaydedin.");
  const encoder = new lamejs.Mp3Encoder(1, 44100, 96),
    bytes = [];
  const samples = decoded.getChannelData(0);
  for (let i = 0; i < samples.length; i += 1152) {
    const pcm = Int16Array.from(samples.subarray(i, i + 1152), (v) =>
      Math.round(32767 * Math.min(1, Math.max(-1, v))),
    );
    const chunk = encoder.encodeBuffer(pcm);
    if (chunk.length) bytes.push(chunk);
  }
  bytes.push(encoder.flush());
  return new Blob(bytes, { type: "audio/mpeg" });
}
window.examRecording = (() => {
  const get = (id) => document.getElementById(id);
  const record = get("record"),
    end = get("finishRecording"),
    player = get("listenBack"),
    save = get("saveRecording"),
    notice = get("recordStatus");
  let active,
    url,
    version = 0;
  function reset() {
    version++;
    if (active) {
      active.stop();
      active = null;
    }
    if (url) {
      player.pause();
      player.removeAttribute("src");
      URL.revokeObjectURL(url);
      url = null;
    }
    record.disabled = false;
    end.hidden = player.hidden = save.hidden = true;
    notice.textContent = "";
  }
  addEventListener("pagehide", reset);
  record.onclick = async () => {
    reset();
    const session = version;
    record.disabled = true;
    let stream;
    try {
      window.speechSynthesis?.cancel();
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
        throw Error();
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const close = () => stream.getTracks().forEach((t) => t.stop());
      if (session !== version) {
        close();
        return;
      }
      const recorder = new MediaRecorder(stream),
        parts = [];
      const timer = setTimeout(() => {
        if (session === version) active?.stop();
      }, 180000);
      active = {
        stop() {
          clearTimeout(timer);
          if (recorder.state !== "inactive") recorder.stop();
          close();
          end.hidden = true;
        },
      };
      end.onclick = () => active?.stop();
      recorder.ondataavailable = (e) => parts.push(e.data);
      recorder.onstop = async () => {
        clearTimeout(timer);
        close();
        if (session !== version) return;
        active = null;
        end.hidden = true;
        try {
          notice.textContent = "MP3 hazırlanıyor…";
          const mp3 = await examMp3(
            new Blob(parts, { type: recorder.mimeType }),
          );
          if (session !== version) return;
          url = URL.createObjectURL(mp3);
          player.src = url;
          player.hidden = save.hidden = false;
          save.onclick = () =>
            download(mp3, "DijiMedu-Dinleme-" + get("grade").value + ".mp3");
          notice.textContent = "Kaydı dinleyip indirebilirsiniz.";
        } catch {
          if (session === version)
            notice.textContent = "Kayıt okunamadı. Tekrar deneyin.";
        } finally {
          if (session === version) record.disabled = false;
        }
      };
      recorder.start();
      end.hidden = false;
      notice.textContent = "Mikrofon açık · En fazla 3 dakika";
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      if (session === version) {
        reset();
        notice.textContent =
          "Mikrofon açılamadı. Tarayıcı iznini kontrol edin.";
      }
    }
  };
  return { reset };
})();
