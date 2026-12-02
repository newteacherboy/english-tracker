(() => {
  'use strict';

  let dialog;
  const token = () => localStorage.getItem('ing_token');
  const escape = value => String(value).replace(/[&<>"']/g, char =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);

  function card({field, title, detail, context = 'Bu özelliği'}, actions) {
    const icon = field
      ? '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>'
      : '<circle cx="12" cy="12" r="9"/><path d="M12 8v4m0 4h.01"/>';
    if (field) {
      title = 'Bilgilerini tamamla';
      detail = context + (field === 'email'
        ? ' kullanmak için geçerli bir e-posta adresi ekle ve öğrenme bilgilerini kaydet.'
        : ' kullanmak için iletişim ve öğrenme bilgilerini tamamla.');
    }
    return '<section class="dm-profile-notice" aria-label="' + escape(title) + '">' +
      '<div class="dm-profile-notice-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icon + '</svg></div>' +
      '<div class="dm-profile-notice-copy" role="status"><h2>' + escape(title) + '</h2>' +
      '<p>' + escape(detail) + '</p></div><div class="dm-profile-notice-actions">' + actions + '</div></section>';
  }

  function dismiss() {
    if (!dialog) return;
    const panel = dialog;
    dialog = null;
    panel.close();
    panel.remove();
  }

  function show(field, owner) {
    if (!field || !owner || token() !== owner) return false;
    if (dialog?.open || document.querySelector('.kb-perde')) return true;
    const panel = document.createElement('dialog');
    panel.className = 'dm-profile-notice-dialog';
    panel.setAttribute('aria-labelledby','dmProfileNoticeTitle');
    panel.innerHTML = card({field},
      '<button type="button" data-complete-profile>Bilgilerimi Tamamla <span aria-hidden="true">›</span></button>' +
      '<button type="button" data-close-profile-notice>Kapat</button>');
    panel.querySelector('h2').id = 'dmProfileNoticeTitle';
    panel.querySelector('[data-close-profile-notice]').onclick = dismiss;
    panel.querySelector('[data-complete-profile]').onclick = () => {
      dismiss();
      if (token() === owner) void window.kisiselBilgilerAc?.();
    };
    panel.addEventListener('close',() => {
      if (dialog === panel) dismiss();
    });
    document.body.append(panel);
    dialog = panel;
    panel.showModal();
    return true;
  }

  document.addEventListener('dm:logout', dismiss);
  document.addEventListener('dm:login', dismiss);
  window.dmProfileNotice = {card,show};
})();
