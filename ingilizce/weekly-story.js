(() => {
  'use strict';
  const themes = {
    a: {name:'Gün doğumu', top:'#7e163d', bottom:'#6f1c40', ink:'#ffd672'},
    b: {name:'Kutup ışıkları', top:'#09254d', bottom:'#00647b', ink:'#fff3d8'}
  };
  const trDay = new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Istanbul', year:'numeric', month:'2-digit', day:'2-digit'});
  function weekXp(log, now = new Date()) {
    const date = trDay.format(now);
    const start = new Date(date + 'T00:00:00Z');
    start.setUTCDate(start.getUTCDate() - (start.getUTCDay() + 6) % 7);
    const monday = start.toISOString().slice(0,10);
    return Object.entries(log || {}).reduce((total,[day,xp]) => total + (day >= monday && day <= date ? Math.max(0, Number(xp) || 0) : 0), 0);
  }

  async function render(canvas, theme, xp) {
    const art = new Image();
    art.src = 'profile-assets/weekly-story-' + theme + '.webp';
    await art.decode();
    const ctx = canvas.getContext('2d');
    const palette = themes[theme];
    const gradient = ctx.createLinearGradient(0,0,0,1920);
    gradient.addColorStop(0,palette.top);
    gradient.addColorStop(.48,palette.top);
    gradient.addColorStop(1,palette.bottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,1080,1920);
    ctx.drawImage(art,0,435,1080,1176);
    const blend = (top, bottom, color, reverse) => {
      const fade = ctx.createLinearGradient(0,top,0,bottom);
      fade.addColorStop(reverse ? 1 : 0,color);
      fade.addColorStop(reverse ? 0 : 1,color + '00');
      ctx.fillStyle = fade;
      ctx.fillRect(0,top,1080,bottom-top);
    };
    blend(435,520,palette.top,false);
    blend(1510,1611,palette.bottom,true);
    const footer = ctx.createLinearGradient(0,1610,0,1920);
    footer.addColorStop(0,palette.bottom);
    footer.addColorStop(1,palette.bottom);
    ctx.fillStyle = footer;
    ctx.fillRect(0,1610,1080,310);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 84px Nunito, system-ui, sans-serif';
    ctx.fillText('Bu hafta',540,230,940);
    ctx.fillStyle = palette.ink;
    ctx.font = '900 150px Nunito, system-ui, sans-serif';
    ctx.fillText(xp.toLocaleString('tr-TR') + ' XP',540,403,970);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 68px Nunito, system-ui, sans-serif';
    ctx.fillText('Dijimedu',540,1800,900);
    return new Promise((resolve,reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('Hikâye görseli hazırlanamadı.')), 'image/png'));
  }

  function open() {
    if (document.getElementById('dmWeeklyStory') || typeof yo === 'undefined') return;
    const xp = weekXp(yo?.log);
    const dialog = document.createElement('dialog');
    dialog.id = 'dmWeeklyStory';
    dialog.className = 'dm-weekly-story';
    dialog.setAttribute('aria-labelledby','dmWeeklyStoryTitle');
    dialog.innerHTML = '<header><span class="dm-story-handle" aria-hidden="true"></span><h2 id="dmWeeklyStoryTitle">Hikâye paylaş</h2><button type="button" data-close aria-label="Kapat">×</button></header><div class="dm-story-themes" aria-label="Hikâye teması"><button type="button" data-theme="a">Gün doğumu</button><button type="button" data-theme="b">Kutup ışıkları</button></div><img class="dm-story-preview" alt=""><p role="status"></p><button type="button" class="dm-bm-story-cta" data-share disabled>Paylaş</button>';
    const preview = dialog.querySelector('img');
    const share = dialog.querySelector('[data-share]');
    const status = dialog.querySelector('[role=status]');
    const canvas = document.createElement('canvas');
    canvas.width=1080;
    canvas.height=1920;
    let request=0, file, url;
    async function choose(theme) {
      const attempt=++request;
      share.disabled=true;
      file=null;
      status.textContent='';
      dialog.querySelectorAll('[data-theme]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.theme===theme)));
      try {
        const blob=await render(canvas,theme,xp);
        if (!dialog.open || attempt!==request) return;
        if (url) URL.revokeObjectURL(url);
        url=URL.createObjectURL(blob);
        file=new File([blob],'Dijimedu-Haftalik-XP.png',{type:'image/png'});
        preview.src=url;
        preview.alt=themes[theme].name+' · Bu hafta '+xp.toLocaleString('tr-TR')+' XP';
        share.disabled=false;
      } catch(error) { if (attempt===request) status.textContent='Hikâye hazırlanamadı. Temayı tekrar seç.'; }
    }
    dialog.addEventListener('click',event => {
      const button=event.target.closest('button');
      if (button?.dataset.theme) void choose(button.dataset.theme);
      if (button?.hasAttribute('data-close') || event.target===dialog) dialog.close();
    });
    share.onclick=async () => {
      if (!file) return;
      if (navigator.canShare?.({files:[file]})) {
        try { await navigator.share({files:[file],title:'Dijimedu · Haftalık XP'}); return; }
        catch(error) { if (error.name==='AbortError') return; }
      }
      const link=document.createElement('a');
      link.href=url;
      link.download=file.name;
      document.body.append(link);
      link.click();
      link.remove();
    };
    dialog.addEventListener('close',() => { if (url) URL.revokeObjectURL(url); dialog.remove(); });
    document.body.append(dialog);
    dialog.showModal();
    void choose('a');
  }
  window.dmWeeklyStory={open};
})();
