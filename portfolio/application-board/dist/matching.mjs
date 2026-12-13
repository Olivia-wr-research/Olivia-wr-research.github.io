import {opportunityDeadlineInfo} from './opportunity.mjs?v=20261213qa';
export const PROFILE_KEY='doctoral-compass-profile-v1';
export function terms(value){return [...new Set(String(value||'').split(/[,，、;；\n]/).map(s=>s.trim().toLowerCase()).filter(Boolean))].slice(0,30);}
export function profile(input){const out={
 target:['masters','phd','postdoc','faculty','research'].includes(input.target)?input.target:'any',
 support:['paid','funded'].includes(input.support)?input.support:'any',
 topics:String(input.topics||'').slice(0,1500),methods:String(input.methods||'').slice(0,1500),countries:Array.isArray(input.countries)?input.countries.filter(v=>typeof v==='string').slice(0,30):[],degree:input.degree||'unknown',english:input.english||'unknown'};if(!['unknown','bachelor','master','doctorate'].includes(out.degree)||!['unknown','yes','no'].includes(out.english))throw Error('Invalid profile');return out;}
const places=[
 ['美国','united states','united states of america','usa','us'],['加拿大','canada'],
 ['荷兰','netherlands','the netherlands'],['瑞士','switzerland'],['挪威','norway'],
 ['丹麦','denmark'],['奥地利','austria'],['德国','germany'],['瑞典','sweden'],
 ['芬兰','finland'],['法国','france'],['比利时','belgium'],['英国','united kingdom','uk'],
 ['爱尔兰','ireland'],['意大利','italy'],['葡萄牙','portugal'],['西班牙','spain'],
 ['中国香港','香港','hong kong','hong kong sar, china','hk'],['新加坡','singapore'],
 ['澳大利亚','澳洲','australia'],['新西兰','new zealand'],['中国大陆','中国','china','mainland china'],
 ['日本','japan'],['韩国','south korea','republic of korea'],['巴西','brazil'],
 ['智利','chile'],['墨西哥','mexico'],['中国台湾','台湾','taiwan']
];
const subjects=[
 ['地理学','geography'],['区域经济','regional economics','regional economy'],
 ['创新政策','innovation policy'],['知识网络','knowledge networks','knowledge network'],
 ['创新网络','innovation networks','innovation network'],['科学合作','scientific collaboration','research collaboration'],
 ['网络科学','network science'],['网络','networks','network'],['数据挖掘','data mining'],['文本挖掘','text mining'],['复杂网络','complex networks'],
 ['引用网络','citation networks'],['跨国网络','transnational networks'],['群体发现','community detection'],
 ['人才地理','talent geography'],['学术交流','scholarly communication'],['科研评价','research assessment'],
 ['创新系统','innovation systems'],['全球创新网络','global innovation networks'],['技术转移','technology transfer'],
 ['创新研究','innovation studies'],['科学政策','science policy'],['知识生产','knowledge production'],
 ['平台经济','platform economy'],['计算社会科学','computational social science'],
 ['城市网络','urban networks'],['社会地理学','social geographies'],['社会网络','social networks','social network'],
 ['空间经济学','spatial economics'],['经济发展','economic development'],['交通','transport','transportation'],
 ['规划','planning'],['城市化','urbanisation','urbanization'],['城市发展','urban development'],
 ['区域研究','regional studies'],['政治地理','political geography'],['文化地理','cultural geography'],
 ['健康地理','health geography'],['发展研究','development studies'],['环境治理','environmental governance'],
 ['人口学','demography'],['移民','migration','immigration','迁移'],['劳动力市场','labour markets','labor markets'],
 ['流动性','mobility','mobilities'],['可达性','accessibility'],['旅游','tourism'],
 ['不平等','inequality','inequalities'],['全球化','globalization','globalisation'],
 ['景观生态','landscape ecology'],['地貌学','geomorphology'],['冰川学','glaciology'],
 ['气候学','climatology'],['水资源','water resources'],['海岸','coastal'],
 ['环境变化','environmental change'],['生物多样性','biodiversity'],['发展地理','development geography'],
 ['灾害','hazards'],['地球系统','earth system','earth systems'],['水文地理','hydrogeography'],
 ['公共政策','public policy'],['组织治理','organizational governance','organisational governance'],
 ['数字治理','digital governance'],['人工智能','artificial intelligence','ai'],
 ['科学计量','scientometrics','bibliometrics','文献计量'],['科学学','science of science'],
 ['人才流动','academic mobility','researcher mobility','scientific mobility','talent mobility','学者流动','科学家流动'],['区域发展','regional development'],
 ['创新','innovation'],['可持续发展','sustainability','sustainable development'],
 ['人文地理','human geography'],['自然地理','physical geography'],['经济地理','economic geography'],
 ['创新地理','geography of innovation','innovation geography'],['城市地理','urban geography'],
 ['社会地理','social geography'],['人口地理','population geography'],['交通地理','transport geography'],
 ['城市','urban','city','cities'],['城市研究','urban studies'],['城市规划','urban planning'],
 ['城市治理','urban governance'],['城市数据科学','urban data science'],['住房','housing'],
 ['人口迁移','human migration','population migration'],['人口流动','human mobility','population mobility'],
 ['空间数据','spatial data'],['空间规划','spatial planning'],['区域规划','regional planning'],
 ['地理信息科学','geographic information science','geographical information science','giscience'],
 ['地球观测','earth observation'],['气候','climate'],['气候变化','climate change'],
 ['环境','environment'],['能源转型','energy transition'],['土地利用','land use'],
 ['水文','hydrology'],['生态学','ecology'],['生物地理','biogeography'],['自然灾害','natural hazards']
];
const methods=[
 ['网络分析','network analysis'],['社会网络分析','social network analysis','sna'],
 ['空间计量','空间计量经济学','spatial econometrics'],['计量经济学','econometrics'],['混合方法','mixed methods'],
 ['指数随机图模型','ergm','exponential random graph models'],['gis','地理信息系统','geographic information system','geographic information systems',
  'geographical information system','geographical information systems'],
 ['遥感','remote sensing'],['空间分析','spatial analysis'],['空间统计','spatial statistics'],
 ['地理人工智能','geoai'],['文本分析','text analysis','text analytics'],
 ['机器学习','machine learning'],['深度学习','deep learning'],
 ['事件史分析','event history','event-history','survival analysis'],['离散选择','discrete choice'],
 ['记录链接','record linkage'],['纵向数据','longitudinal data','panel data'],
 ['访谈','interview','interviews'],['案例研究','case study','case studies'],
 ['质性研究','定性研究','qualitative research'],['定量研究','quantitative research'],
 ['田野调查','fieldwork','field work'],['民族志','ethnography'],
 ['统计','statistics','statistical analysis'],['问卷','survey','questionnaire'],
 ['实验','experiment','experiments'],['数学优化','optimization','optimisation'],
 ['数据分析','data analysis'],['制图','mapping'],['地图学','cartography'],
 ['空间建模','spatial modelling','spatial modeling'],['定量分析','quantitative analysis'],
 ['双重差分','difference in differences','difference-in-differences'],
 ['r'],['python'],['sql'],['参与观察'],['数值模拟'],['野外调查'],['卫星遥感'],['环境建模'],
 ['多变量统计'],['数字制图'],['参与式制图'],['地理可视化'],['视觉民族志'],['编程']
];
const aliases=new Map([...places,...subjects,...methods].flatMap(group=>group.map(alias=>[alias,group])));
const countries=new Set(places.map(group=>group[0]));
const methodTags=new Set(methods.map(group=>group[0]));
export const gisTerm=/(?:^|[^a-z])(?:arc|q|web|post)?gis(?:cience|ci)?(?![a-z])/i;
export function searchAliases(term){return aliases.get(String(term).trim().toLowerCase())||[];}
export function canonicalTerm(value){return searchAliases(value)[0]||String(value).trim().toLowerCase();}
export function countryTerm(value){
 const term=canonicalTerm(value);
 return countries.has(term)?term:'';
}
export function termLabel(term,lang){
 const label={gis:'GIS',sql:'SQL',python:'Python',r:'R',geoai:'GeoAI',ergm:'ERGM',sna:'SNA',ai:'AI'}[String(term).toLowerCase()];
 if(typeof label==='string')return label;
 const group=searchAliases(term);
 return lang==='en'?(group.find(s=>/^[a-z]/i.test(s))||term):canonicalTerm(term);
}
function hits(tokens,vocabulary){
 if(!tokens.length)return [];
 const tags=vocabulary.flatMap(v=>[canonicalTerm(v),String(v).toLowerCase()]);
 return tokens.filter(term=>tags.some(tag=>tag===term||(term==='gis'?gisTerm.test(tag):
  (term.length>=3||/^[\u3400-\u9fff]{2}$/.test(term))&&tag.includes(term))));
}
export function match(job,input,today){
 const p=profile(input),t=[...new Set(terms(p.topics).map(canonicalTerm))],m=[...new Set(terms(p.methods).map(canonicalTerm))];
 const topics=[...job.topics||[],...job.analysisKeywords||[]];
 // Some issuers mix named methods with topics. Only count explicit method tags,
 // never free text, inferred requirements, disciplines or eligibility checks.
 const tagged=m.length?topics.filter(tag=>methodTags.has(canonicalTerm(tag))||gisTerm.test(tag)):[];
 const th=hits(t,topics),mh=hits(m,[...job.methods||[],...tagged]);
 const components=[];if(t.length)components.push({label:'研究兴趣',points:Math.round(70*th.length/t.length),max:70,hits:th});if(m.length)components.push({label:'方法与技能',points:Math.round(30*mh.length/m.length),max:30,hits:mh});
 const total=components.reduce((n,c)=>n+c.max,0),score=total?Math.round(100*components.reduce((n,c)=>n+c.points,0)/total):null;
 const checks=[];
 const left=opportunityDeadlineInfo(job,today).days;checks.push({label:'截止日期',state:left===null?'unknown':left<0?'gap':'review',text:left===null?'未编码，需核实':left<0?'快照日期已过，不按在招推荐':'原帖日期 '+job.deadline+'；当地截止时点需复核'});
 const degreeUnknown=!job.degree||job.degree==='unknown'||p.degree==='unknown';
 const degreeGap=(job.degree==='master'&&p.degree==='bachelor')||(job.degree==='phd'&&p.degree!=='doctorate');
 checks.push({label:'学历要求',state:degreeUnknown?'unknown':degreeGap?'gap':'review',text:!job.degree||job.degree==='unknown'?'岗位要求未完整编码':p.degree==='unknown'?'尚未填写你的学历':degreeGap?'当前学历低于公告要求；请核对取得学位的时点及官方例外条件':'请核对专业、学位认可及取得学位的时点'});
 const language=String(job.language||'').trim();
 const languageUnknown=!language || /^(?:unknown|未单独核验|未核实|未注明|未确认)/i.test(language)
   || /未核实语言|未说明|核对官方语言|须查校方当期要求|按官方语言要求|标准及豁免请查/.test(language);
 checks.push({label:'英语要求',state:languageUnknown||p.english==='unknown'?'unknown':p.english==='no'?'gap':'review',text:languageUnknown?'岗位语言信息未编码':p.english==='unknown'?'尚未填写英语准备情况':p.english==='no'?'英语准备存在缺口':'自述可用英语；证书与具体等级未核验'});
 const preferred=p.countries.some(c=>canonicalTerm(c)===canonicalTerm(job.country));
 checks.push({label:'地区偏好',state:!p.countries.length?'unknown':preferred?'preference':'gap',text:!p.countries.length?'未设地区偏好':preferred?'符合你选择的地区':'不在你的地区偏好中（不是资格不符）'});
 return {score,components,checks,expired:left!==null&&left<0,overlap:[...new Set([...th,...mh])],label:score===null?'未设置匹配':score>=65?'较高关键词重合':score>=30?'部分关键词重合':'关键词重合较少'};
}
