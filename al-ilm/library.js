'use strict';
const el=id=>document.getElementById(id);
const pages={
 books:['Books and Manuscripts','book','manuscript'],
 articles:['Writings','article','research','essay','review','reflection'],
 urdu:['اردو'],audio:['Audio Lectures','audio'],video:['Video Lectures','video'],
 news:['Announcements and Events','event','announcement','forthcoming'],saved:['Saved Publications'],about:['About the Scholar']};
let catalogue,version='';
const saved=new Set(JSON.parse(localStorage.getItem('alilm.saved')||'[]'));
function theme(dark){
 document.documentElement.dataset.theme=dark?'dark':'light';
 el('themeToggle').textContent=dark?'Light mode':'Dark mode';
 localStorage.setItem('alilm.theme',document.documentElement.dataset.theme);
}
theme(localStorage.getItem('alilm.theme')==='dark');
el('themeToggle').onclick=()=>theme(document.documentElement.dataset.theme!=='dark');
el('menuToggle').onclick=()=>el('menuToggle').setAttribute('aria-expanded',el('navLinks').classList.toggle('open'));
function node(tag,text,parent){
 const x=document.createElement(tag);x.textContent=text||'';parent.append(x);return x;
}
function url(path){
 if(!path)return '';
 const dest=new URL(path.startsWith('/')?'./'+path.slice(1):path,location.href);
 return dest.protocol==='https:'||dest.origin===location.origin?dest.href:'';
}
function display(p){
 const box=el('reading');box.hidden=false;box.lang=p.language;box.dir='auto';
 el('heading').textContent=p.title;
 const back=node('a','Back to library',box);back.href='#books';
 node('p',[p.author,p.edition,p.publication_details].filter(Boolean).join(' · '),box);
 for(const field of ['subtitle','description','contents','preview'])if(p[field])node('p',p[field],box);
 const toggle=node('button','',box);
 function label(){toggle.textContent=saved.has(p.slug)?'Remove from saved':'Save publication'}
 label();toggle.onclick=()=>{if(saved.has(p.slug))saved.delete(p.slug);else saved.add(p.slug);localStorage.setItem('alilm.saved',JSON.stringify([...saved]));label()};
 if(p.purchase&&url(p.purchase))node('a','Purchase',box).href=url(p.purchase);
 if(!['read','download'].includes(p.access))return;
 if(p.file&&['audio','video'].includes(p.kind)){
 const player=node(p.kind,'',box);player.src=url(p.file);player.controls=true;player.preload='metadata';
 if(p.captions){const track=node('track','',player);track.kind='subtitles';track.src=url(p.captions);track.srclang=p.language;track.default=true}
 const key='alilm.time.'+p.slug;player.onloadedmetadata=()=>player.currentTime=Number(localStorage.getItem(key)||0);
 player.ontimeupdate=()=>localStorage.setItem(key,Math.floor(player.currentTime));
 const speed=node('select','',box);speed.setAttribute('aria-label','Playback speed');
 for(const value of [0.75,1,1.25,1.5,2])speed.add(new Option(value+'×',value,false,value===1));
 speed.onchange=()=>player.playbackRate=Number(speed.value);
 }else if(p.youtube&&/^[\w-]{11}$/.test(p.youtube))node('a','Watch on YouTube',box).href='https://www.youtube.com/watch?v='+p.youtube;
 else if(p.format==='.pdf'&&p.file){const frame=node('iframe','',box);frame.title=p.title;frame.src=url(p.file);node('a','Open PDF',box).href=url(p.file)}
 else if(p.reader){
 fetch(url(p.reader)).then(r=>r.json()).then(data=>{
 if(location.hash!=='#p/'+p.slug)return;
 const frame=node('iframe','',box);frame.title=p.title;frame.setAttribute('sandbox','');
 frame.srcdoc='<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; style-src &apos;unsafe-inline&apos;"><style>body{font:20px/1.95 Georgia,serif;color:#18233b;background:#f7f4ec;padding:1em}</style><article dir="auto">'+data.html+'</article>';
 }).catch(()=>node('p','Reader unavailable. Please try again.',box));
 }
 if(p.access==='download'&&p.download){const link=node('a','Download',box);link.href=url(p.download);link.download=''}
}
function render(){
 if(!catalogue)return;
 const hash=location.hash.slice(1),page=Object.hasOwn(pages,hash)?hash:'books';
 const term=el('query').value.trim().toLowerCase(),lang=el('language').value;
 const section=pages[page],results=el('results');
 results.replaceChildren();el('profile').replaceChildren();el('reading').replaceChildren();el('reading').hidden=true;
 el('filters').hidden=page==='about'||hash.startsWith('p/');
 el('heading').textContent=section[0];el('status').textContent='';
 if(hash.startsWith('p/')){const p=catalogue.items.find(x=>x.slug===hash.slice(2));if(p)display(p);else el('status').textContent='Publication unavailable.';return}
 if(page==='about'){
 const profile=catalogue.profile;
 el('profile').textContent=profile?['name','biography','education','academic_interests','contributions','research_interests','contact','official_links'].map(k=>profile[k]).filter(Boolean).join('\n\n'):'The scholar’s biography has yet to be published.';return;
 }
 if(term)el('heading').textContent='Search results';
 const items=catalogue.items.filter(p=>{
 if(lang&&p.language!==lang)return false;
 if(term)return [p.title,p.author,p.category,p.description,p.subtitle].join(' ').toLowerCase().includes(term);
 if(page==='saved')return saved.has(p.slug);
 if(page==='urdu')return p.language==='ur';
 return section.includes(p.kind);
 });
 if(!items.length)el('status').textContent=term||lang?'No matching publications.':page==='saved'?'You have no saved publications.':page==='urdu'?'ابھی کوئی تحریر شائع نہیں ہوئی۔':'No publications yet.';
 for(const p of items){
 const card=node('article','',results);card.className='card';card.dir='auto';card.lang=p.language;
 if(p.cover){const img=node('img','',card);img.alt='';img.src=url(p.cover);img.loading='lazy'}
 const title=node('h3','',card);node('a',p.title,title).href='#p/'+p.slug;
 node('p',[p.author,p.category].filter(Boolean).join(' · '),card);
 }
}
function navigate(){
 el('navLinks').classList.remove('open');el('menuToggle').setAttribute('aria-expanded','false');
 el('query').value='';el('language').value='';render();
 if(location.hash&&location.hash!=='#home')el('library').scrollIntoView();
}
window.addEventListener('hashchange',navigate);
el('filters').onsubmit=e=>{e.preventDefault();render()};
el('query').oninput=el('language').onchange=render;
async function refresh(){
 try{const r=await fetch('catalog.json',{cache:'no-cache'});if(!r.ok)throw Error();
 const raw=await r.text();if(raw===version)return;
 const data=JSON.parse(raw);if(data.schema!==1||!Array.isArray(data.items))throw Error();
 const first=!catalogue;catalogue=data;version=raw;first?navigate():render();
 }catch{el('status').textContent='Unable to refresh the catalogue. Retrying automatically.'}
}
refresh();setInterval(()=>{if(!document.hidden)refresh()},60000);
