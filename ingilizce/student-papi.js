/* The same SVG and reactions as first-discovery.js. No navigation listeners. */
window.dmStudentIntroPapi = function(mood) {
  const safe = ['merhaba','havali','mutlu','alkis','sevinc','cosku','dusunme','teselli','uyku'].includes(mood) ? mood : 'merhaba';
  // DMPapi installs its shared facial expression and wing animations on first use.
  const live = window.DMPapi?.html?.(safe, 'Papi');
  const intro = window.dmPapiSplash?.characterMarkup?.();
  return intro?.replace('class="dm-papi-character-svg"', 'class="dm-papi-character-svg dmp m-'+safe+'"') || live || '';
};
