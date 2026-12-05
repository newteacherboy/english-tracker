/* Teacher assignments open and submit within the parent's existing session. */
(() => {
  'use strict';

  const lessonTags = new Set('P BR H1 H2 H3 H4 H5 H6 STRONG B EM I U BLOCKQUOTE OL UL LI TABLE THEAD TBODY TR TH TD HR CODE PRE DIV SPAN'.split(' '));
  function lessonText(html, target) {
    const template = document.createElement('template');
    template.innerHTML = html;
    function copy(node, container) {
      if (node.nodeType === Node.TEXT_NODE) {
        container.append(document.createTextNode(node.textContent));
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE || ['SCRIPT', 'STYLE', 'TEMPLATE', 'IFRAME'].includes(node.tagName)) return;
      const safe = lessonTags.has(node.tagName) ? document.createElement(node.tagName) : container;
      if (safe !== container) container.append(safe);
      node.childNodes.forEach(child => copy(child, safe));
    }
    template.content.childNodes.forEach(node => copy(node, target));
  }

  const shuffle = values => {
    const result = values.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  };

  window.dmParentHomework = function create({ render, api, esc, returnToList }) {
    let root;
    let audioRun = 0;
    const stopAudio = () => {
      audioRun++;
      window.dmSharedVoice?.cancel();
      window.speechSynthesis?.cancel();
    };
    function close() {
      stopAudio();
      root = null;
      return returnToList();
    }

    async function open(assignmentId) {
      const {homework} = await api('parentHomeworkOpen', {assignmentId});
      const { title, content, questions } = homework;
      const answers = [];
      const kindLabel = {ders:'Konu Anlatımı',hikaye:'Hikâye',diyalog:'Diyalog'}[homework.kind];
      let cursor = 0;

      function frame(body) {
        stopAudio();
        render('Ödev', '<div id="pcAssignedHomework"><p class="pc-badge">'+esc(kindLabel)+' · '+esc(content.level)+'</p><h1>'+esc(title)+'</h1>'+body+'</div>',
          {back:true,noNav:true,screen:'teacher-homework'});
        root = document.getElementById('pcAssignedHomework');
        return root;
      }

      const transcript = () => '<details class="pc-hw-body" open><summary>Metin</summary>'+
        content.lines.map(([speaker,line])=>'<p><strong>'+esc(speaker)+'</strong><br>'+esc(line)+'</p>').join('')+'</details>';

      function bindAudio() {
        const button = root.querySelector('[data-hw-listen]');
        if (!button) return;
        button.onclick = () => {
          const status = root.querySelector('[data-hw-audio-status]');
          try {
            stopAudio();
            const run = audioRun;
            const lines = content.lines.map(line => line[1]).filter(Boolean);
            const full = lines.join(' ');
            const queue = window.dmSharedVoice?.urlFor(full,'en') ? [full] : lines;
            let i = 0;
            function next(){
              if(run !== audioRun || i >= queue.length)return;
              window.dmPlayEnglishLine(queue[i++],.85,next,()=>{
                if(run === audioRun)status.textContent = 'Ses açılamadı. Metni okuyarak devam edebilirsin.';
              });
            }
            next();
          } catch {
            status.textContent = 'Ses açılamadı. Metni okuyarak devam edebilirsin.';
          }
        };
      }

      const listen = '<button type="button" class="pc-secondary" data-hw-listen>Dinle</button><p class="pc-error" data-hw-audio-status role="status"></p>';

      function intro() {
        frame((content.lines ? listen+transcript() : '<div class="pc-hw-body" data-lesson-text></div>'+
          (content.examples.length ? '<details class="pc-hw-body"><summary>Örnek cümleler</summary>'+
             content.examples.map(example=>'<p><strong>'+esc(example.en)+'</strong><br>'+esc(example.tr)+'</p>').join('')+'</details>' : ''))+
          '<button type="button" class="pc-primary" data-hw-begin>Sorulara Başla</button>');
        if (content.lines) bindAudio();
        else lessonText(content.explanation, root.querySelector('[data-lesson-text]'));
        root.querySelector('[data-hw-begin]').onclick = questionView;
      }

      function resultView(result) {
        frame('<section class="pc-hw-body"><h2>'+(result.saved?'Ödev teslim edildi':'Bu test henüz tamamlanmadı')+'</h2>'+
          '<p>'+esc(result.correct)+' / '+esc(result.total)+' doğru</p>'+
          '<p>'+(result.saved?'Sonuç öğretmenin ödev raporuna kaydedildi.':'Konuyu inceleyip soruları yeniden çözebilirsin.')+'</p></section>'+
          '<button type="button" class="pc-primary" data-hw-return>Ödevlere Dön</button>'+
          '<button type="button" class="pc-secondary" data-hw-repeat>Tekrar Çöz</button>');
        root.querySelector('[data-hw-return]').onclick = close;
        root.querySelector('[data-hw-repeat]').onclick = () => { cursor=0;answers.length=0;intro(); };
      }

      function questionView() {
        const question = questions[cursor], final = cursor === questions.length-1;
        const choices = question.options ? shuffle(question.options) : [];
        const parts = question.parts ? shuffle(question.parts) : [];
        let selected = '';
        const chosenParts = [];
        frame('<progress class="pc-hw-progress" max="'+questions.length+'" value="'+(cursor+1)+'" aria-label="Soru ilerlemesi"></progress>'+
          '<p class="pc-muted">Soru '+(cursor+1)+' / '+questions.length+'</p>'+
          (content.lines ? (question.skill==='listening' ? listen : '')+transcript() : '')+
          '<form data-hw-question><h2>'+esc(question.prompt)+'</h2>'+
          (question.hint ? '<p class="pc-muted">'+esc(question.hint)+'</p>' : '')+
          (question.type==='writing' ? '<label class="pc-field">İngilizce cevabın<input name="answer" maxlength="180" autocomplete="off" required></label>' :
            question.type==='order' ? '<p class="pc-note" data-hw-order aria-live="polite">Kelimeleri sırayla seç.</p><div class="pc-hw-choices">'+
              parts.map((part,index)=>'<button type="button" data-hw-part="'+index+'">'+esc(part)+'</button>').join('')+'</div><button type="button" class="pc-secondary" data-hw-clear>Temizle</button>' :
            '<div class="pc-hw-choices">'+choices.map((option,index)=>'<button type="button" data-hw-option="'+index+'" aria-pressed="false">'+esc(option)+'</button>').join('')+'</div>')+
          '<p class="pc-error" data-hw-error role="status"></p><button type="submit" class="pc-primary" data-hw-next disabled>'+
          (final?'Ödevi Teslim Et':'Sonraki Soru')+'</button></form>');
        if (content.lines && question.skill==='listening') bindAudio();
        const form = root.querySelector('[data-hw-question]'),next = form.querySelector('[data-hw-next]');
        const update = () => { next.disabled = !selected.trim(); };
        form.querySelectorAll('[data-hw-option]').forEach(button=>button.onclick=()=>{
          selected=choices[Number(button.dataset.hwOption)];
          form.querySelectorAll('[data-hw-option]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
          update();
        });
        const order = form.querySelector('[data-hw-order]');
        if(order){
          function showOrder(){
            order.textContent=chosenParts.join(' ')||'Kelimeleri sırayla seç.';
            selected=chosenParts.length===parts.length?chosenParts.join(' '):'';
            update();
          }
          form.querySelectorAll('[data-hw-part]').forEach(button=>button.onclick=()=>{
            chosenParts.push(parts[Number(button.dataset.hwPart)]);button.disabled=true;showOrder();
          });
          form.querySelector('[data-hw-clear]').onclick=()=>{
            chosenParts.length=0;form.querySelectorAll('[data-hw-part]').forEach(button=>button.disabled=false);showOrder();
          };
        }
        if (form.elements.answer) form.elements.answer.oninput = () => {selected=form.elements.answer.value;update();};
        let submitting = false;
        form.addEventListener('submit', async event=>{
          event.preventDefault();event.stopPropagation();
          if (submitting || !selected.trim()) return;
          answers[cursor]=question.type==='writing'?selected.trim():selected;
          if (!final) { cursor++;questionView();return; }
          submitting=true;next.disabled=true;next.textContent='Kaydediliyor…';
          const error=form.querySelector('[data-hw-error]');error.textContent='';
          try {
            const response=await api('parentHomeworkSubmit',{assignmentId,version:homework.version,answers});
            if (form.isConnected) resultView(response);
          } catch(e) {
            if (form.isConnected) { error.textContent=e.message;next.textContent='Teslimi Tekrar Dene';next.disabled=false; }
          } finally { submitting=false; }
        });
      }
      intro();
    }

    return {open,close};
  };
})();
