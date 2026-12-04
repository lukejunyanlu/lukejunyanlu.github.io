import { createAlbum } from './album.js?v=18';
import { renderNews, renderTeaching } from './updates.js';
import { createAbout } from './about.js?v=18';
import { academicMeta, renderPublications, renderCV, renderResearch } from './academic.js';
import { lightingAt } from './daylight.js';
import { ui } from './i18n.js';
const $=s=>document.querySelector(s), panel=$('#content-panel'), body=$('#panel-body'), audio=$('#studio-audio');
audio.volume=.35;
const media=matchMedia('(prefers-reduced-motion: reduce)');
let lang='en',reduced=media.matches,studio=null,previousFocus=null,currentEntry=null,audioContext=null,gain=null,chairMode=false;
const lightMode='live';
const about=createAbout({onReturn:()=>studio?.reset()});
const album=createAlbum({getLanguage:()=>lang,returnFocus:()=>$('#room-canvas').focus({preventScroll:true})});
document.querySelectorAll('[data-open-album]').forEach(btn=>btn.addEventListener('click',()=>album.open(btn)));
const sceneTime=()=>Date.now();
const entryMeta=id=>({
 news:{title:t().newsLabel,kicker:lang==='zh'?'学术近况':'RECENT UPDATES'},
 teaching:{title:t().teaching,kicker:lang==='zh'?'课程与角色':'COURSES & ROLES'}
}[id]||academicMeta(id,lang));
const roomState={chair:false,drawer:false,lamp:true};
const t=()=>ui[lang];
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function syncTime(){document.body.dataset.lightPhase=lightingAt(sceneTime()).phase;}
setInterval(syncTime,1000);
function announce(text){$('#status').textContent=text;}
function syncMotion(){document.body.classList.toggle('reduce-motion',reduced);studio?.setReducedMotion(reduced);}
function syncMusic(){const playing=!audio.paused;$('#music-symbol').textContent=playing?'Ⅱ':'▶';$('#music-label').textContent=playing?t().pauseMusic:t().playMusic;$('#music-toggle').setAttribute('aria-label',playing?t().pauseMusic:t().playMusic);$('#music-toggle').setAttribute('aria-pressed',String(playing));$('#music-status').textContent=playing?t().musicPlaying:t().musicPaused;document.body.classList.toggle('is-playing',playing);studio?.setPlaying(playing);syncActions();}
function syncActions(){$('[data-scene-action="lamp"]').setAttribute('aria-pressed',String(roomState.lamp));$('[data-scene-action="drawer"]').setAttribute('aria-pressed',String(roomState.drawer));$('[data-scene-action="music"]').setAttribute('aria-pressed',String(!audio.paused));}
function syncChair(){document.body.classList.toggle('moving-chair',chairMode);}
function applyLanguage(next){lang=next==='zh'?'zh':'en';document.documentElement.lang=lang==='zh'?'zh-CN':'en';document.title=t().title;document.querySelector('meta[name="description"]').content=t().description;document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=t()[el.dataset.i18n]);document.querySelectorAll('[data-i18n-aria]').forEach(el=>el.setAttribute('aria-label',t()[el.dataset.i18nAria]));document.querySelectorAll('[data-lang]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.lang===lang)));syncMotion();syncMusic();syncChair();syncTime();about.setLanguage(lang);studio?.setLanguage(lang);if(currentEntry)renderPanel();announce(currentEntry?`${t().opened} ${entryMeta(currentEntry).title}`:t().loaded);}
async function toggleMusic(){try{if(!audio.paused){audio.pause();return;}if(!audioContext){const Context=window.AudioContext||window.webkitAudioContext;if(Context){audioContext=new Context();const source=audioContext.createMediaElementSource(audio);gain=audioContext.createGain();source.connect(gain);gain.connect(audioContext.destination);audio.volume=1;}}if(gain)gain.gain.value=Number($('#music-volume').value)/100;else audio.volume=Number($('#music-volume').value)/100;if(audioContext?.state==='suspended')await audioContext.resume();await audio.play();}catch(error){$('#music-status').textContent=t().musicError;console.warn('Audio playback:',error.message);}}
$('#music-toggle').addEventListener('click',toggleMusic);audio.addEventListener('play',syncMusic);audio.addEventListener('pause',syncMusic);audio.addEventListener('error',()=>$('#music-status').textContent=t().musicError);
$('#music-volume').addEventListener('input',e=>{const value=Number(e.target.value)/100;if(gain)gain.gain.value=value;else audio.volume=value;$('#volume-output').textContent=`${e.target.value}%`;});
media.addEventListener('change',e=>{reduced=e.matches;syncMotion();});

function renderPanel(){const expanded=[...body.querySelectorAll('details[open][data-abstract]')].map(el=>el.dataset.abstract);const d=entryMeta(currentEntry);panel.classList.add('academic-panel');panel.querySelector('.content-tag').textContent=lang==='zh'?'JUNYAN LU · 学术书房':'JUNYAN LU · COMMUNICATION RESEARCH LAB';$('#panel-title').textContent=d.title;$('#panel-kicker').textContent=d.kicker;body.innerHTML=({research:renderResearch,publications:renderPublications,cv:renderCV,news:renderNews,teaching:renderTeaching})[currentEntry](lang);expanded.forEach(id=>body.querySelector('[data-abstract="'+id+'"]')?.setAttribute('open',''));}
function openEntry(id,trigger){if(id==='archive')id='publications';if(!entryMeta(id))return;currentEntry=id;const focusTarget=trigger||document.activeElement;if(!panel.open||!panel.contains(focusTarget))previousFocus=focusTarget;renderPanel();document.body.classList.add('has-panel');studio?.focus(id==='research'||id==='news'||id==='teaching'?id:'archive');if(!panel.open)panel.showModal();$('.panel-scroll').scrollTop=0;$('#close-panel').focus({preventScroll:true});announce(t().opened+' '+entryMeta(id).title);}
function restoreRoom(){if(!currentEntry)return;currentEntry=null;document.body.classList.remove('has-panel');studio?.reset();previousFocus?.focus({preventScroll:true});announce(t().roomStatus);}
function closePanel(){if(panel.open){panel.close();restoreRoom();}}
panel.addEventListener('close',restoreRoom);panel.addEventListener('cancel',e=>{e.preventDefault();closePanel();});
panel.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const items=[...panel.querySelectorAll('button:not([disabled]),a[href],summary,[tabindex="0"]')].filter(el=>!el.hidden&&el.offsetParent!==null&&el.tabIndex>=0),first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}});
panel.addEventListener('click',e=>{const r=panel.getBoundingClientRect();if(e.target===panel&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closePanel();});
function onRoomAction(id,value){if(id==='album'){album.open($('#room-canvas'));return;}if(id==='music'){toggleMusic();return;}if(id==='chairMode'){chairMode=value;syncChair();return;}if(id==='chairMoved'){announce(t().chairMoved);return;}roomState[id]=value;syncActions();announce(t()[id+'Status']);}
document.querySelectorAll('[data-scene-action]').forEach(el=>{
 el.addEventListener('click',e=>studio?.interact(el.dataset.sceneAction,e.shiftKey?'left':'right'));
 if(el.dataset.sceneAction==='chair')el.addEventListener('keydown',e=>{const step={ArrowLeft:[-.18,0],ArrowRight:[.18,0],ArrowUp:[0,-.18],ArrowDown:[0,.18]}[e.key];if(step){e.preventDefault();studio?.moveChair(...step);}else if(e.key==='Home'){e.preventDefault();studio?.resetChair();}else if(e.key==='Escape'){e.preventDefault();studio?.setChairMode(false);$('#room-canvas').focus({preventScroll:true});}});
 el.addEventListener('blur',()=>studio?.setChairMode(false));
});
document.addEventListener('click',e=>{const language=e.target.closest('[data-lang]');if(language){applyLanguage(language.dataset.lang);return;}const target=e.target.closest('[data-open]');if(target)openEntry(target.dataset.open,target,target.dataset.tab);const action=e.target.closest('[data-action]');if(action){if(action.dataset.action==='music')toggleMusic();else studio?.interact(action.dataset.action);}});
$('#close-panel').addEventListener('click',closePanel);$('#back-to-room').addEventListener('click',closePanel);
$('.brand').addEventListener('click',e=>{e.preventDefault();closePanel();about.returnToStudio();});$('#reset-view').addEventListener('click',()=>{studio?.reset();announce(t().roomStatus);});$('#rotate-left').addEventListener('click',()=>studio?.orbit(-.12));$('#rotate-right').addEventListener('click',()=>studio?.orbit(.12));$('#zoom-in').addEventListener('click',()=>studio?.zoom(.9));$('#zoom-out').addEventListener('click',()=>studio?.zoom(1.1));
applyLanguage('en');
try{const {createStudio}=await import('./scene.js?v=19');studio=createStudio({canvas:$('#room-canvas'),stage:$('#stage'),onSelect:openEntry,onAction:onRoomAction,reducedMotion:reduced,getTime:sceneTime});studio.setLanguage(lang);document.body.classList.add('scene-ready');$('#loading').hidden=true;announce(t().loaded);}catch(error){console.error('Studio renderer unavailable:',error);$('#loading').hidden=true;$('#scene-fallback').hidden=false;document.body.classList.add('scene-failed');$('#room-canvas').tabIndex=-1;document.querySelectorAll('[data-scene-action],[data-action]').forEach(el=>el.disabled=true);announce(t().failed);}
if(new URLSearchParams(location.search).has('qa'))Object.defineProperty(window,'studioDiagnostics',{value:()=>({ready:!!studio,timeMode:lightMode,sceneEpoch:sceneTime(),entry:currentEntry,language:lang,audio:{paused:audio.paused,time:audio.currentTime,duration:audio.duration,volume:gain?gain.gain.value:audio.volume,context:audioContext?.state},...studio?.diagnostics()}),writable:false});
