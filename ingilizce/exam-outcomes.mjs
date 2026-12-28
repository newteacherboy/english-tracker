import {bookletScopeLabel} from './exam-rich-core.mjs?v=29';
export function writtenTag(bank,selection,row,index){
 const edited=selection.slotEdits?.[selection.version+':'+index];
 return bookletScopeLabel(bank,selection)+' · '+(edited?'Kaynak kazanım (kontrol edin)':'Kazanım')+' · '+row.code;
}
export function customTag(spec,row){
 return (spec.customCounts?'Zümre dağılımı':spec.scenario?'Senaryo '+spec.scenario:'Özel sınav')+' · Kazanım · '+row.code;
}
