import { cv } from './academic-data.js';

const newsEntries=[
  [
    "2026-07-15",
    "July 15, 2026",
    "2026 \u5e74 7 \u6708 15 \u65e5",
    "Excited to share a new paper with Dr. Ch\u2019Ree Essary and Katie Cushing in the <em>Journal of Science Communication</em>! We looked at how humor shapes perceptions of government science organizations. <a href=\"https://jcom.sissa.it/article/pubid/JCOM_2504_2026_A04/\">Read the article</a>.",
    "\u5f88\u9ad8\u5174\u5206\u4eab\u6211\u4e0e Ch\u2019Ree Essary \u535a\u58eb\u3001Katie Cushing \u5728 <em>Journal of Science Communication</em> \u53d1\u8868\u7684\u65b0\u8bba\u6587\uff01\u6211\u4eec\u63a2\u8ba8\u4e86\u5e7d\u9ed8\u5982\u4f55\u5f71\u54cd\u516c\u4f17\u5bf9\u653f\u5e9c\u79d1\u5b66\u673a\u6784\u7684\u770b\u6cd5\u3002<a href=\"https://jcom.sissa.it/article/pubid/JCOM_2504_2026_A04/\">\u9605\u8bfb\u8bba\u6587</a>\u3002"
  ],
  [
    "2026-06",
    "June 2026",
    "2026 \u5e74 6 \u6708",
    "Thrilled that the paper I coauthored with my Ph.D. advisor, Dr. Eyun-Jung Ki (<a href=\"https://sites.ua.edu/eyunjungki/ki-lab/\">Ki Lab</a>), received a Top Student Paper Award from the Public Relations Division at the 76th Annual International Communication Association Conference! <a style=\"display:inline-block;margin:.45rem 0 0;padding:.15rem .55rem;border:1px solid #b69f76;border-radius:999px;text-decoration:none;font-size:.82em;white-space:nowrap\" href=\"https://www.icahdq.org/mpage/ICA26\">ICA 2026</a>",
    "\u5f88\u9ad8\u5174\u6211\u4e0e\u535a\u58eb\u5bfc\u5e08 Eyun-Jung Ki \u535a\u58eb\uff08<a href=\"https://sites.ua.edu/eyunjungki/ki-lab/\">Ki Lab</a>\uff09\u5408\u8457\u7684\u8bba\u6587\uff0c\u5728\u7b2c 76 \u5c4a\u56fd\u9645\u4f20\u64ad\u5b66\u4f1a\u5e74\u4f1a\u4e0a\u83b7\u5f97\u4e86\u516c\u5171\u5173\u7cfb\u5206\u4f1a\u7684\u6700\u4f73\u5b66\u751f\u8bba\u6587\u5956\uff01 <a style=\"display:inline-block;margin:.45rem 0 0;padding:.15rem .55rem;border:1px solid #b69f76;border-radius:999px;text-decoration:none;font-size:.82em;white-space:nowrap\" href=\"https://www.icahdq.org/mpage/ICA26\">ICA 2026</a>"
  ],
  [
    "2026-04",
    "April 2026",
    "2026 \u5e74 4 \u6708",
    "Another highlight from this spring: the paper I coauthored with Mario Cerna received a Top Student Paper Award from the Political Communication Division at the 96th Annual Southern States Communication Association Convention. <a style=\"display:inline-block;margin:.45rem 0 0;padding:.15rem .55rem;border:1px solid #b69f76;border-radius:999px;text-decoration:none;font-size:.82em;white-space:nowrap\" href=\"https://www.ssca.net/convention/2026-convention/\">SSCA 2026</a>",
    "\u4eca\u5e74\u6625\u5929\u7684\u53e6\u4e00\u4ef6\u559c\u4e8b\uff1a\u6211\u4e0e Mario Cerna \u5408\u8457\u7684\u8bba\u6587\uff0c\u5728\u7b2c 96 \u5c4a\u7f8e\u56fd\u5357\u90e8\u4f20\u64ad\u5b66\u4f1a\u5e74\u4f1a\u4e0a\u83b7\u5f97\u4e86\u653f\u6cbb\u4f20\u64ad\u5206\u4f1a\u7684\u6700\u4f73\u5b66\u751f\u8bba\u6587\u5956\u3002 <a style=\"display:inline-block;margin:.45rem 0 0;padding:.15rem .55rem;border:1px solid #b69f76;border-radius:999px;text-decoration:none;font-size:.82em;white-space:nowrap\" href=\"https://www.ssca.net/convention/2026-convention/\">SSCA 2026</a>"
  ]
];
export function renderNews(lang){const zh=lang==='zh';return `<ol class="academic-news">${newsEntries.map(([date,enDate,zhDate,en,cn])=>`<li><time datetime="${date}">${zh?zhDate:enDate}</time><p>${zh?cn:en}</p></li>`).join('')}</ol>`;}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderTeaching(lang){
 const zh=lang==='zh';
 const roleName={ 'Lab Instructor': '实验课教师', 'Teaching Assistant': '助教' };
 return `<p class="teaching-lead">${zh?'阿拉巴马大学教学经历':'Teaching at The University of Alabama'}</p><ul class="teaching-courses">${cv.teaching.filter(r=>/^(Lab Instructor|Teaching Assistant) · /.test(r.title)).map(r=>{const [role,code]=r.title.split(' · ');return `<li><strong>${esc(code)} · ${esc(r.place)}</strong><span>${esc(zh?roleName[role]:role)} <span aria-hidden="true">·</span> ${esc(r.date)}</span></li>`;}).join('')}</ul>`;
}
