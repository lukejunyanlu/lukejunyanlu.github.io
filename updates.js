import { cv } from './academic-data.js';

const newsEntries=[
 ['2026-07-15','July 15, 2026','2026 年 7 月 15 日','My coauthors and I published a study in the <em>Journal of Science Communication</em> on how humor shapes perceptions of government science organizations. <a href="https://jcom.sissa.it/article/pubid/JCOM_2504_2026_A04/">Read the article</a>.','我与合作者在 <em>Journal of Science Communication</em> 发表了一项研究，探讨幽默如何影响公众对政府科学机构的看法。<a href="https://jcom.sissa.it/article/pubid/JCOM_2504_2026_A04/">阅读论文</a>。'],
 ['2026-06','June 2026','2026 年 6 月','Our paper received a Top Student Paper Award from the Public Relations Division at the International Communication Association (ICA) Annual Conference.','我们的论文获得国际传播学会（ICA）年会公共关系分会的最佳学生论文奖。'],
 ['2026-04','April 2026','2026 年 4 月','Our paper received a Top Student Paper Award from the Political Communication Division at the Southern States Communication Association (SSCA) Convention.','我们的论文获得美国南部传播学会（SSCA）年会政治传播分会的最佳学生论文奖。']
];
export function renderNews(lang){const zh=lang==='zh';return `<ol class="academic-news">${newsEntries.map(([date,enDate,zhDate,en,cn])=>`<li><time datetime="${date}">${zh?zhDate:enDate}</time><p>${zh?cn:en}</p></li>`).join('')}</ol>`;}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderTeaching(lang){
 const zh=lang==='zh';
 const roleName={ 'Lab Instructor': '实验课教师', 'Teaching Assistant': '助教' };
 return `<p class="teaching-lead">${zh?'阿拉巴马大学教学经历':'Teaching at The University of Alabama'}</p><ul class="teaching-courses">${cv.teaching.filter(r=>/^(Lab Instructor|Teaching Assistant) · /.test(r.title)).map(r=>{const [role,code]=r.title.split(' · ');return `<li><strong>${esc(code)} · ${esc(r.place)}</strong><span>${esc(zh?roleName[role]:role)} <span aria-hidden="true">·</span> ${esc(r.date)}</span></li>`;}).join('')}</ul>`;
}
