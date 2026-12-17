// Load only the selected book's answer tables. A failed download can be retried.
export async function answersForBook(key) {
  const lower = ['3','4','4m','5','5a','5b','6','6c'].includes(key);
  const tables = await Promise.all([
    ['4','5b','8c','6c','7c','5','6','7'].includes(key) ? import('./uploaded-keys.js?v=20261218-v1') : {},
    lower ? import('./keys-lower.js?v=20261217-keys2') : import('./keys-upper.js?v=20261217-elt1'),
    ['3','5a','5b','6c','8','9'].includes(key) ? import('./answer-steps.js?v=20261217-keys2') : {},
    ['4','4m','7m','8m','9','10','11','11y','12'].includes(key) ? import('./guide-answers.js?v=822') : {}
  ]);
  return Object.assign({}, ...tables);
}
let catalogPromise;
export const boardEditions = {
  '4': [['4m','MEB Kitabı'], ['4','Pasifik Yayınları']],
  '5c': [['5a','1. Kitap','Temalar 1–8'], ['5b','2. Kitap','Temalar 9–16']],
  '7': [['7m','MEB Kitabı'], ['7','Bilim ve Kültür Yayınları']],
  '8': [['8m','MEB Kitabı'], ['8','Bilim ve Kültür Yayınları']],
  '11': [['11','Spice Up · MEB'], ['11y','Yıldırım Yayınları']]
};
export async function mediaForBook(book) {
  if (['8','11','11y','12','4m','7m','8m','7c','8c'].includes(book)) {
    const response=await fetch(new URL('./edition-'+(book==='8'?'8bk':book)+'.json?v=821',import.meta.url));
    if(!response.ok)throw Error('Kitap dizini yüklenemedi.');
    return {...await response.json(),edition:!['7c','8c'].includes(book)};
  }
  catalogPromise ??= fetch(new URL('./book-media-index.json?v=816', import.meta.url))
    .then(response => {
      if (!response.ok) throw Error('Kitap kaynakları yüklenemedi.');
      return response.json();
    }).catch(error => { catalogPromise = null; throw error; });

  const data = (await catalogPromise)[book] || {pages:{},units:{}};
  if(book==='6c' && data.catalog){
    const response=await fetch(new URL('./regions-6c.json?v=20261218-v1',import.meta.url));
    if(response.ok){
      const regions=await response.json();
      for(const theme of data.catalog.themes)for(const page of theme.pages){
        if(!page.areas.length && regions[page.number]) page.areas=regions[page.number];
      }
    }
  }
  if(['4','7'].includes(book)){
    for(const page of Object.values(data.pages))for(const qr of page.qr||[]){
      const match=/^Track (\d+)$/i.exec(qr.title);
      if(match)qr.track=Number(match[1]);
    }
    return {...data,book,assetBook:book};
  }
  return {...data,book};
}

