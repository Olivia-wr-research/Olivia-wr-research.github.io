import {gisTerm} from './matching.mjs?v=20261213qa';
import {noticeCategory} from './reviewed-catalogue.mjs';
import {calendarDate} from './calendar-date.mjs?v=product-ready-20261106';
import {opportunityCategory} from './opportunity-category.mjs';
import {opportunityState,opportunityDeadlineInfo,isConcreteOpportunity} from './opportunity.mjs?v=20261229cn';
export function trackOf(j){return ['programme','intake','study'].includes(opportunityCategory(j))?'study':'work';}
export function levelOf(j){
 if(j.degreeType==='masters'||/^masters?[-_]/i.test(j.type||''))return 'masters';
 if(trackOf(j)==='study')return 'phd';
 if(j.type==='postdoc'||/Postdoctoral|博士后/i.test(j.titleEn||j.title||''))return 'postdoc';
 if(j.type==='assistant')return 'assistant';
 if(j.type==='faculty')return 'faculty';
 return 'research';
}
export function regionOf(j){
 const c=j.countryEn||j.country;
 if(/United States|Canada|Brazil|Mexico|Chile|美国|加拿大|巴西|墨西哥|智利/.test(c))return 'americas';
 if(/Singapore|Malaysia|Thailand|Indonesia|Vietnam|Philippines|新加坡|马来西亚|泰国|印尼|越南|菲律宾/.test(c))return 'seasia';
 if(/Australia|New Zealand|澳大利亚|新西兰/.test(c))return 'oceania';
 if(/China|Hong Kong|Japan|Korea|Taiwan|中国|香港|日本|韩国|台湾/.test(c))return 'easia';
 if(/Portugal|Iceland|Luxembourg|Poland|Czech|Slov|Croatia|Greece|Estonia|Latvia|Lithuania|Hungary|Romania|葡萄牙|冰岛|卢森堡|波兰|捷克|克罗地亚|希腊|爱沙尼亚|拉脱维亚|立陶宛|匈牙利|罗马尼亚|United Kingdom|Sweden|Germany|Switzerland|Netherlands|Finland|Belgium|France|Norway|Denmark|Austria|Spain|Italy|Ireland|英国|瑞典|德国|瑞士|荷兰|芬兰|比利时|法国|挪威|丹麦|奥地利|西班牙|意大利|爱尔兰/.test(c))return 'europe';
 return 'other';
}
export function disciplineOf(j){
 const s=[j.field,j.fieldEn,...j.topics||[]].join(' ');
 const tags=[];
 if(gisTerm.test(s)||(j.methods||[]).some(v=>gisTerm.test(v))||/spatial data|geospatial|GeoAI|地理信息|空间数据|遥感|remote sensing|earth observation|地球观测/i.test(s))tags.push('gis');
 if(/human|urban|social|economic|politic|mobility|人文|城市|社会|经济|政治|规划|移民|人口|创新|旅游|交通|住房|治理|区域|迁移|劳工|民族志|政策/i.test(s))tags.push('human');
 if(/physical|climate|environment|hydro|glaci|自然|气候|环境|水文|冰川|地球系统|生态|气象|降水|洪水|海洋|可持续|森林|碳储|农业|能源/i.test(s))tags.push('physical');
 return tags.length?tags:['general'];
}
export function matchesGeo(j,{track='study',level='all',region='all',discipline='all',time='all',kind='all'}={},today=calendarDate()){
 if(opportunityCategory(j)==='learning')return false;
 if(track!=='all'&&trackOf(j)!==track)return false;
 if(level!=='all'&&levelOf(j)!==level)return false;
 if(region!=='all'&&regionOf(j)!==region)return false;
 if(discipline!=='all'&&!disciplineOf(j).includes(discipline))return false;
 if(kind==='education'?trackOf(j)!=='study':kind!=='all'&&opportunityCategory(j)!==kind)return false;
 if(time==='europe-issue')return !!j.europeIssue;
 if(time==='notice')return noticeCategory(j,today)==='notice';
 if(time==='manual')return ['redirect','changed','uncertain','unknown','conflict'].includes(noticeCategory(j,today));
 if(time==='open')return opportunityState(j,today).eligibleForOpenRecommendation;
 if(time==='long')return !!j.longTerm;
 if(time==='rolling')return isConcreteOpportunity(j)&&j.deadlineType==='rolling'&&!['closed','conflict'].includes(opportunityState(j,today).state);
 if(time==='unknown')return ['unknown','conflict'].includes(opportunityState(j,today).state);
 if(time==='14'||time==='30'||time==='90'){const d=opportunityDeadlineInfo(j,today).days;return d!==null&&d>=0&&d<=Number(time)&&opportunityState(j,today).state!=='closed';}
 return true;
}
