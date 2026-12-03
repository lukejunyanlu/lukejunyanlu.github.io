import { cv } from './academic-data.js';

const words={
 en:{about:'About',role:'UA · Ph.D. Student',eyebrow:'ABOUT',title:'Junyan Lu',position:'Ph.D. Student in Communication and Information Sciences',institution:'The University of Alabama',school:'College of Communication & Information Sciences',intro:'My research interests are strategic communication, misinformation in public relations, and organization–public relationship management.',contact:'Get in touch',background:'Academic background',phd:'Ph.D. studies · Communication and Information Sciences',ma:'M.A. · Integrated Marketing Communication',ba:'B.SocSc. · Media and Social Communication',teaching:'Research and teaching',teachingText:'Research Assistant at The University of Alabama since August 2024. Lab Instructor for CIS260, Intro to Consumer and Media Research Resources, August–December 2025.',fullCV:'Full CV',download:'Download CV (PDF)',papers:'Publications',back:'Back to the studio',scroll:'Scroll to About',swipe:'Swipe here to scroll',portrait:'Junyan Lu — professional portrait from the UA directory',source:'Profile and portrait: UA directory',cvSource:'Academic details: November 2026 CV',roomHelp:'Drag the room to look around · Use + / − to zoom',mobileHelp:'Drag the room to explore · Pinch to zoom · Swipe the edge to scroll'},
 zh:{about:'关于',role:'阿拉巴马大学 · 博士生',eyebrow:'关于',title:'Junyan Lu',position:'传播与信息科学博士生',institution:'阿拉巴马大学',school:'传播与信息科学学院',intro:'我的研究兴趣包括战略传播、公共关系中的错误信息，以及组织与公众的关系管理。',contact:'联系我',background:'学术经历',phd:'博士阶段 · 传播与信息科学',ma:'文学硕士 · 整合营销传播',ba:'社会科学学士 · 媒体与社会传播',teaching:'研究与教学',teachingText:'自 2024 年 8 月起担任阿拉巴马大学研究助理；2025 年 8–12 月担任 CIS260（消费者与媒体研究资源导论）实验课教师。',fullCV:'完整简历',download:'下载简历（PDF）',papers:'发表论文',back:'返回书房',scroll:'下滑了解我',swipe:'在此滑动页面',portrait:'Junyan Lu — UA 官方目录专业头像',source:'个人页与头像：UA 官方目录',cvSource:'学术资料：2026 年 11 月简历',roomHelp:'拖动房间环顾 · 使用 + / − 缩放',mobileHelp:'拖动房间探索 · 双指缩放 · 沿侧边滑动页面'}
};
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function createAbout({onReturn}){
 const section=document.querySelector('#about'),track=document.querySelector('.studio-scroll-track');
 section.innerHTML=`<div class="about-card"><p class="about-eyebrow" data-about-text="eyebrow"></p><div class="about-profile"><a class="about-portrait" href="https://cis.ua.edu/directory/junyan-lu/" target="_blank" rel="noopener noreferrer"><span class="portrait-initials" aria-hidden="true">JL</span><img src="https://cis.ua.edu/wp-content/uploads/sites/4/2025/11/Junyan-Lu-4-946x1024.jpg" width="946" height="1024" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a><div><h2 id="about-title" tabindex="-1" data-about-text="title"></h2><p class="about-role" data-about-text="position"></p><p class="about-school"><strong data-about-text="institution"></strong><span data-about-text="school"></span></p></div></div><p class="about-intro" data-about-text="intro"></p><a class="about-email" href="mailto:${cv.email}">${cv.email}</a><section class="about-background"><h3 data-about-text="background"></h3><ol id="about-education"></ol></section><section class="about-teaching"><h3 data-about-text="teaching"></h3><p data-about-text="teachingText"></p></section><div class="about-links"><button data-open="cv" data-about-text="fullCV"></button><a href="${cv.pdf}" download="Junyan-Lu-CV.pdf" data-about-text="download"></a><button data-open="publications" data-about-text="papers"></button></div><p class="about-source"><a href="https://cis.ua.edu/directory/junyan-lu/" target="_blank" rel="noopener noreferrer" data-about-text="source"></a><span data-about-text="cvSource"></span></p><a class="about-return" href="#studio"><span aria-hidden="true">↑</span><span data-about-text="back"></span></a></div>`;
 const portrait=section.querySelector('img');
 portrait.addEventListener('load',()=>portrait.parentElement.classList.add('portrait-loaded'));
 portrait.addEventListener('error',()=>{portrait.hidden=true;portrait.parentElement.classList.add('portrait-unavailable');});
 if(portrait.complete&&portrait.naturalWidth)portrait.parentElement.classList.add('portrait-loaded');
 let pending=false,focusTimer;
 const reduced=()=>document.body.classList.contains('reduce-motion');
 function update(){pending=false;const start=track.getBoundingClientRect().top+scrollY,p=Math.max(0,Math.min(1,(scrollY-start)/(innerHeight*.9)));track.style.setProperty('--about-progress',String(p));document.body.classList.toggle('about-view',p>.55);document.querySelector('.about-nav').setAttribute('aria-current',p>.55?'location':'false');}
 function queueUpdate(){if(!pending){pending=true;requestAnimationFrame(update);}}
 function go(id,{push=true,focus=true,smooth=true}={}){
  const hash=id==='about'?'#about':'#studio';
  if(push&&location.hash!==hash)history.pushState(null,'',hash);
  if(id==='studio')onReturn?.();
  const behavior=smooth&&!reduced()?'smooth':'instant';
  if(id==='studio')window.scrollTo({top:track.getBoundingClientRect().top+scrollY,behavior});
  else section.scrollIntoView({behavior,block:'start'});
  clearTimeout(focusTimer);if(focus)focusTimer=setTimeout(()=>document.querySelector(id==='about'?'#about-title':'#room-canvas').focus({preventScroll:true}),smooth&&!reduced()?650:0);
 }
 document.addEventListener('click',e=>{const a=e.target.closest('a[href="#about"],a[href="#studio"]');if(!a)return;e.preventDefault();go(a.hash.slice(1));});
 const locationChanged=()=>{if(location.hash==='#about'||location.hash==='#studio')go(location.hash.slice(1),{push:false,smooth:false});};
 addEventListener('popstate',locationChanged);addEventListener('hashchange',locationChanged);
 addEventListener('scroll',queueUpdate,{passive:true});addEventListener('resize',queueUpdate,{passive:true});
 requestAnimationFrame(()=>{update();if(location.hash==='#about')go('about',{push:false,smooth:false});});
 return {setLanguage(lang){const w=words[lang];document.querySelectorAll('[data-about-text]').forEach(e=>e.textContent=w[e.dataset.aboutText]);portrait.alt=w.portrait;portrait.parentElement.setAttribute('aria-label',w.portrait);section.querySelector('#about-education').innerHTML=cv.education.map((r,i)=>`<li><span>${escape(r.date)}</span><div><strong>${escape([w.phd,w.ma,w.ba][i])}</strong><p>${escape(r.place)}</p></div></li>`).join('');queueUpdate();},returnToStudio(){go('studio');}};
}
