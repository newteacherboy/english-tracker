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
 window.DMTeacherActivityStorage={open};
})();
