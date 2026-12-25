// Transport for the existing credential-authenticated dm_exam_bank RPC.
// The server, not the UI, decides who can receive private content.
const programs=['standard','cyd'];
export function availableRichPrograms(response){
 if(response?.ok!==true||!Array.isArray(response.richPrograms))return [];
 return programs.filter(p=>response.richPrograms.includes(p));
}
export async function requestRichProgram(bankRequest,program){
 if(!programs.includes(program)||typeof bankRequest!=='function')throw Error('Geçersiz program');
 const response=await bankRequest('list',{richProgram:program});
 if(response?.ok!==true)throw Error('Yetki veya oturum geçersiz');
 const bank=response.richPractice;
 if(!availableRichPrograms(response).includes(program)||!bank||(bank.program??'standard')!==program||bank.status!=='editorial-draft'||bank.term!==1||bank.exam!==2||!Array.isArray(bank.groups)||bank.groups.length<1||bank.groups.length>3000||!bank.scenarios)throw Error('Özel havuz yayınlanmadı veya geçersiz');
 return bank;
}
// Invalidate pending requests on programme changes, local import, or disposal.
export function createRichLoadGate(isAuthorized){
 let generation=0,disposed=false;
 return {
  begin(){if(disposed||!isAuthorized())throw Error('Yetki veya oturum geçersiz');return ++generation},
  current(ticket){return !disposed&&ticket===generation&&isAuthorized()},
  invalidate(){generation++},
  dispose(){disposed=true;generation++}
 };
}
