import {noticeCategory} from './reviewed-catalogue.mjs';
import {calendarDate} from './calendar-date.mjs?v=product-ready-20261106';
export {searchText,queryFor} from './search-query.mjs?v=20261213qa';
import {opportunityState,effectiveDeadline,applicationTimingLabel,opportunityStatusLabel} from './opportunity.mjs?v=20261213qa';
import {language,field} from './i18n.mjs?v=product-ready-20261106';

export const tr=(zh,en)=>language==='en'?en:zh;
export const $=s=>document.querySelector(s);
export function el(tag,text,cls){
 const n=document.createElement(tag);
 if(text!=null)n.textContent=text;
 if(cls)n.className=cls;
 return n;
}
const paths={
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 6 0 0 1 16 0',
 moon:'M21 13.1A9.2 9.2 0 1 1 10.9 3 7.2 7.2 0 0 0 21 13.1Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M18.5 18.5 20 20M4 20l1.5-1.5M18.5 5.5 20 4',
 search:'M18.5 10.5a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-2.2 5.8L22 22',
 sliders:'M2 6h5m4 0h11M2 18h11m4 0h5M11 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM18 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
 reset:'M3 4v6h6M3.5 10a9 9 0 1 1 1.8 8',
 sort:'M6 20V4l-4 4m4-4 4 4M18 4v16l4-4m-4 4-4-4',
 list:'M3 5h18v5H3zM3 14h18v5H3z',
 table:'M3 4h18v16H3zM3 9h18M3 14.5h18M9 9v11m6-11v11',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 up:'M5 12l7-7 7 7m-7-7v15',
 bookmark:'M5.5 21V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v16L12 16.5z',
 external:'M14 4h6v6m0-6L10 14M9 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5',
 pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
 calendar:'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2q-9 10 0 20 9-10 0-20Z',
 school:'M2 9l10-6 10 6Z M5 12v6m4.5-6v6m5-6v6m4.5-6v6M2 21h20',
};
export function icon(name){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.classList.add('glyph');
 p.setAttribute('d',paths[name]);svg.append(p);return svg;
}
export const namedPlace=x=>x&&!/^(未核实|未知|待核实|unknown|unverified|not verified|not stated)$/i.test(x.trim());
// The listing can predate the last check of the application portal. Use only
// evidence that independently qualifies under the same public status rules.
export function verifiedOn(job,today=calendarDate()){
 if(!opportunityState(job,today).eligibleForOpenRecommendation)return '';
 const dates=[];
 for(const e of job.fieldEvidence||[]){
  if(e.field!=='current_open_status'||!opportunityState({...job,fieldEvidence:[e]},today).eligibleForOpenRecommendation)continue;
  const stamp=e.observedAt||job.currentOpenStatusCheckedAt;
  if(!stamp)continue;
  const zoned=/(?:Z|[+-]\d\d:\d\d)$/i.test(stamp)&&Number.isFinite(Date.parse(stamp));
  dates.push(zoned?calendarDate(stamp):stamp.slice(0,10));
 }
 return dates.sort().at(-1)||'';
}
export function checkCaption(job,today){
 const date=verifiedOn(job,today);
 if(date)return tr('在招复核 ','Availability verified ')+date;
 if(job.review?.signal==='confirmed')return tr('截止依据复查 ','Deadline rechecked ')+job.review.observed;
 if(job.review?.date)return tr('公告核对 ','Notice checked ')+job.review.date;
 return job.checkedAt?tr('资料核对 ','Listing checked ')+job.checkedAt:'';
}
// One label for the card, detail view, side-by-side comparison and exports.
export function availabilityLabel(j,lang='zh',today=calendarDate()){
 const labels={
  open:['近期核实在招','Verified open'],programme:['常设项目','Programme'],
  conflict:['信息有冲突','Conflicting information'],closed:['申请已结束','Applications closed'],
  past:['截止日期已过','Deadline passed'],not_yet_open:['尚未开放','Not yet open'],
  unknown:['受理待核实','Check availability'],
  notice:['公告已查 · 受理待确认','Notice reviewed · check portal'],
  uncertain:['受理信息不足','Insufficient evidence'],
  redirect:['原帖已跳转','Original link redirects'],
  changed:['公告需复查','Recheck notice']
 };
 return (labels[noticeCategory(j,today)]||labels.unknown)[lang==='en'?1:0];
}
export function availability(j,today){
 const badge=el('span',availabilityLabel(j,language,today),'status-tag '+noticeCategory(j,today));
 badge.title=opportunityStatusLabel(j,language,today);
 return badge;
}
export function deadlineView(j,today){
 const slot=el('div',null,'timing'),s=opportunityState(j,today),date=effectiveDeadline(j);
 const label=applicationTimingLabel(j,language,today);
 const simple=date&&!j.portalSubmissionDeadline;
 if(simple){
  const d=el('time',date);d.dateTime=date;
  const days=s.deadline.days;
  const caption=days===0?tr('今日截止，核对时区','Due today, check timezone'):tr('距截止 '+days+' 天',days+(days===1?' day left':' days left'));
  slot.append(icon('calendar'),d,el('strong',caption,days<=14?'urgent':''));
 }else slot.append(icon('clock'),el('span',label));
 slot.title=label;return slot;
}
export function saveControl(j,selected,onSave){
 const b=el('button',null,'bookmark');
 const label=selected?tr('已收藏','Saved'):tr('收藏','Save');
 b.title=selected?tr('取消收藏，保留清单记录','Unsave and keep application'):label;
 b.setAttribute('aria-pressed',String(selected));b.setAttribute('aria-label',label+' · '+field(j,'title'));
 b.dataset.saveId=j.id;b.append(icon('bookmark'),el('span',label));b.onclick=()=>onSave(j);
 return b;
}
export function setupShell(){
 for(const n of document.querySelectorAll('i[data-icon]'))n.replaceWith(icon(n.dataset.icon));
 const theme=$('.theme-switch'),key='terrafar-appearance';
 function setTheme(dark){
  document.body.classList.toggle('night-mode',dark);
  theme.setAttribute('aria-pressed',String(dark));theme.replaceChildren(icon(dark?'sun':'moon'));
 }
 try{setTheme(localStorage.getItem(key)==='night');}catch{}
 theme.onclick=()=>{
  const dark=!document.body.classList.contains('night-mode');setTheme(dark);
  try{localStorage.setItem(key,dark?'night':'day');}catch{}
 };
 const up=$('#back-top');
 up.onclick=()=>{scrollTo(0,0);$('.brand').focus({preventScroll:true});};
 window.addEventListener('scroll',()=>up.hidden=scrollY<640,{passive:true});
 document.addEventListener('keydown',e=>{
  if(e.key!=='/'||e.altKey||e.metaKey||e.ctrlKey||e.isComposing||e.target.closest('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open],body.route-open'))return;
  e.preventDefault();$('#search').focus();
 });
 const toggle=$('#filter-toggle');
 function filters(open){
  toggle.setAttribute('aria-expanded',String(open));$('.layout').classList.toggle('show-filters',open);
  if(open){$('#country').focus({preventScroll:true});$('#filters').scrollIntoView({block:'nearest'});}
 }
 toggle.onclick=()=>filters(toggle.getAttribute('aria-expanded')!=='true');
 $('#filter-done').onclick=()=>{filters(false);toggle.focus();$('.results-head').scrollIntoView({block:'start'});};
 const form=$('#search-form');
 form.onsubmit=e=>{e.preventDefault();$('#results-title').focus({preventScroll:true});$('.results-head').scrollIntoView({block:'start'});};
 for(const b of document.querySelectorAll('.suggestions button'))b.onclick=()=>{
  $('#search').value=b.textContent;$('#search').dispatchEvent(new Event('input',{bubbles:true}));form.requestSubmit();
 };
 function labels(){
  for(const n of document.querySelectorAll('[data-en]')){
   n.dataset.zh??=n.textContent;
   n.textContent=tr(n.dataset.zh,n.dataset.en);
  }
  $('#assistant-link').href='application-assistant.html'+(language==='en'?'?lang=en':'');
  $('#search').placeholder=tr('试试“欧洲 岗位制博士”或学校、研究方向','Try “Europe PhD”, a school or a research topic');
 }
 labels();window.addEventListener('languagechange',labels);
}
