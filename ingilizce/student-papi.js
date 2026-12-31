// Use the active "Papi 3D Giriş" artwork and its original expression rig.
(()=>{
 const moods=new Set(['idle','mutlu','merhaba','sevinc','cosku','saskin','uzgun','teselli','dusunme','uyku','havali','alkis']);
 window.dmStudentIntroPapi=(mood='merhaba')=>{
  const safe=moods.has(mood)?mood:'merhaba';
  const intro=window.dmPapiSplash?.characterMarkup?.();
  const fallback=window.DMPapi?.html?.(safe,'Papi');
  return intro?.replace('class="dm-papi-character-svg"','class="dm-papi-character-svg dmp m-'+safe+'"')||fallback||'<img src="holiday-splashes/papi-panel.svg" alt="Papi" style="width:100%;height:100%;object-fit:contain">';
 };
 window.dmStudentIntroPapi.styles=()=>{
  if(!document.getElementById('dmPapiCss'))window.DMPapi?.html?.('idle');
  return document.getElementById('dmPapiCss')?.textContent||'';
 };
 window.dmStudentIntroPapi.styles();
})();
