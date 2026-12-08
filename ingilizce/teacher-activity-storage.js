(() => {
 'use strict';
 function open(legacyStorage) {
  const legacyKey='dm_teacher_activity_preview_v1';
  const database=new Promise((resolve,reject)=>{
   const request=indexedDB.open('dijimedu-teacher-activities',1);
   request.onupgradeneeded=()=>{
    const store=request.result.createObjectStore('activities',{keyPath:'id'});
    store.createIndex('questionSet',['type','signature'],{unique:true});
   };
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>reject(request.error);
  });
  const ready=database.then(async db=>{
   const legacy=JSON.parse(legacyStorage?.getItem(legacyKey)||'[]');
   if(!legacy.length)return db;
   await new Promise((resolve,reject)=>{
    const transaction=db.transaction('activities','readwrite');
    transaction.oncomplete=resolve;
    transaction.onabort=()=>reject(transaction.error);
    const store=transaction.objectStore('activities');
    for(const activity of legacy){
     if(!activity?.id||!activity?.type||!activity?.signature)continue;
     const request=store.add(activity);
     request.onerror=event=>{
      if(request.error?.name==='ConstraintError'){event.preventDefault();event.stopPropagation();}
     };
    }
   });
   legacyStorage.removeItem(legacyKey);
   return db;
  });
  // The database may be blocked by browser policy. Handle that before a studio action opens it.
  ready.catch(()=>{});
  const temporary=[];
  async function transaction(mode,run) {
   const db=await ready;
   return new Promise((resolve,reject)=>{
    const operation=db.transaction('activities',mode);
    const request=run(operation.objectStore('activities'));
    operation.oncomplete=()=>resolve(request.result);
    operation.onabort=()=>reject(request.error||operation.error);
   });
  }
  return {
   list:async()=>{
    try{return [...temporary,...(await transaction('readonly',store=>store.getAll())).sort((a,b)=>(b.savedAt||0)-(a.savedAt||0))];}
    catch(error){
     if(['QuotaExceededError','InvalidStateError','SecurityError','UnknownError'].includes(error?.name))return temporary.slice();
     throw error;
    }
   },
   save:async activity=>{
    try{await transaction('readwrite',store=>store.add({...activity,savedAt:Date.now()}));}
    catch(error){
     if(error?.name==='ConstraintError')throw Error('Bu soru seti zaten kayıtlı. Yeniden oluştur.');
     if(['QuotaExceededError','InvalidStateError','SecurityError','UnknownError'].includes(error?.name)){
      const snapshot={...activity,unsaved:true};
      temporary.unshift(snapshot);
      return snapshot;
     }
     throw error;
    }
    return activity;
   }
  };
 }
 function cloud({credential,legacyStorage,isOwner}) {
  const migrationKey='dm_teacher_activity_cloud_import_v1';
  const endpoint='https://nxfqlutulxqzqgwewssd.supabase.co/rest/v1/rpc/dm_teacher_activity_store';
  let importPromise;
  async function request(operation,activity){
   if(!isOwner())throw Error('Öğretmen oturumu değişti.');
   const response=await fetch(endpoint,{
    method:'POST',cache:'no-store',signal:AbortSignal.timeout(18000),
    headers:{'Content-Type':'application/json',apikey:'sb_publishable_K9h4CnyaL8xb8B98o8aaFw_s9cMikuF'},
    body:JSON.stringify({credential,operation,activity})
   }).catch(()=>{throw Error('Etkinlik sunucusuna ulaşılamadı. Bağlantıyı kontrol edip tekrar dene.');});
   if(!isOwner())throw Error('Öğretmen oturumu değişti.');
   const responseData=await response.json().catch(()=>null);
   if(responseData?.error==='unauthorized')throw Error('Öğretmen oturumunu yeniden aç.');
   if(responseData?.error==='duplicate')throw Error('Bu soru seti zaten kayıtlı. Yeniden oluştur.');
   if(responseData?.error==='invalid')throw Error('Etkinlik kaydı geçersiz veya çok büyük.');
   if(!response.ok||responseData?.ok!==true)throw Error('Etkinlik sunucusu yanıt veremedi. Tekrar dene.');
   return responseData;
  }
  async function importDevice(){
   try{if(legacyStorage?.getItem(migrationKey)==='1')return;}catch{}
   const local=open(legacyStorage);
   const records=await local.list().catch(()=>[]);
   for(const record of records)await request('import',record);
   if(records.length)try{legacyStorage?.setItem(migrationKey,'1');}catch{}
  }
  function sync(){
   importPromise??=importDevice().catch(error=>{importPromise=null;throw error;});
   return importPromise;
  }
  return {
   sync,
   async list(){await sync();return (await request('list')).items;},
   async save(activity){await sync();return (await request('save',activity)).item;}
  };
 }
 window.DMTeacherActivityStorage={open,cloud};
})();
