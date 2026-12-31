/* Original DijiMedu 3D mascot assets; no tab transitions. */
window.dmStudentIntroPapi = function(mood) {
  const pose = ['cosku','alkis','sevinc','mutlu','havali'].includes(mood) ? 'papi-reward-v2.png' : ['dusunme','teselli','saskin'].includes(mood) ? 'papi-help-v2.png' : 'papi-loading.webp';
  return '<svg class="dm-papi-character-svg dm-real-papi" viewBox="0 0 400 440" aria-hidden="true" width="100%" height="100%"><image href="'+pose+'" x="0" y="0" width="400" height="440" preserveAspectRatio="xMidYMid meet"/></svg>';
};
