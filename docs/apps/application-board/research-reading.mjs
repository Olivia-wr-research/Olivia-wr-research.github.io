// A reading describes a named work. It never changes the appointment,
// the profile's declared interests, its funding or its supervision status.
import {fold,scholarTopics} from './scholars.mjs?v=20261214fields';
import {canonicalTerm,termLabel,searchAliases,gisTerm} from './matching.mjs?v=20261213guide2';

const entries=[
 ['地图学','cartography'],['专题制图','thematic cartography'],['制图','mapping'],
 ['空间可视化','spatial visualization','spatial visualisation'],['地理可视化','geovisualization','geovisualisation'],
 ['地球观测','earth observation'],['大地测量','geodesy'],['测绘学','geomatics'],
 ['摄影测量','photogrammetry'],['激光雷达','lidar'],['空间建模','spatial modelling','spatial modeling'],
 ['气候','climate'],['古气候','paleoclimate','palaeoclimate'],['古气候学','palaeoclimatology','paleoclimatology'],
 ['气候变化','climate change'],['气候科学','climate science'],['气候模拟','climate modeling','climate modelling'],
 ['大气科学','atmospheric science','atmospheric sciences'],['气象学','meteorology'],
 ['冰冻圈','cryosphere'],['冰川地貌','glacial geomorphology'],['冻土','permafrost'],
 ['海洋环流','ocean circulation'],['海洋学','oceanography'],['海岸过程','coastal processes'],
 ['土壤地理','soil geography'],['土壤科学','soil science'],['泥炭地','peatlands','peatland'],
 ['地质学','geology'],['地球物理学','geophysics'],['地球化学','geochemistry'],['火山学','volcanology'],
 ['河流科学','river science'],['河流地貌','fluvial geomorphology'],['生态水文学','ecohydrology'],
 ['环境遥感','environmental remote sensing'],['规划与地理信息科学','planning and geographic information science'],
 ['空间计量经济学','spatial econometrics'],['地理数据科学','geographic data science','geographical data science'],
 ['GIS 与遥感','geographical information science and remote sensing','geographic information science and remote sensing'],
 ['地理空间分析','geospatial analysis'],['地理空间数据科学','geospatial data science'],
 ['自然地理与地理空间科学','physical geography and geospatial science'],
 ['水循环','water cycle'],['碳循环','carbon cycle'],['地球科学','earth sciences','earth science'],
 ['全球变化','global change'],['地球系统科学','earth system science'],['气候治理','climate governance'],
 ['城市设计','urban design'],['城市经济学','urban economics'],['土地利用','land use'],
 ['土地利用变化','land use change'],['历史地理','historical geography'],['环境经济学','environmental economics'],
 ['水文学','hydrology'],['基础设施','infrastructure'],['环境','environment'],['智慧城市','smart cities','smart city'],
 ['生物地球化学','biogeochemistry'],['交通规划','transport planning','transportation planning'],
 ['城市出行','urban mobility'],['空间科学','spatial sciences'],['环境地理','environmental geography'],
 ['房地产','real estate'],['城市与区域规划','urban and regional planning'],['城市政策','urban policy'],
 ['建筑学','architecture'],['空间数据科学','spatial data science'],['气候适应','climate adaptation','climate change adaptation'],
 ['农业','agriculture'],['健康','health'],['城市社会学','urban sociology'],['环境规划','environmental planning'],
 ['政治经济学','political economy'],['绿色基础设施','green infrastructure'],['性别','gender'],
 ['乡村地理','rural geography'],['乡村发展','rural development'],['生物地理学','biogeography'],
 ['区域科学','regional science'],['交通系统','transport systems','transportation systems'],
 ['可持续城市','sustainable cities'],['可持续交通','sustainable transport','sustainable transportation'],
 ['城市更新','urban renewal','urban regeneration'],['城市韧性','urban resilience'],['地理信息学','geoinformatics'],
 ['暴雨洪涝','stormwater flooding'],['洪水风险','flood risk'],['海岸地貌','coastal geomorphology'],
 ['自然灾害','natural hazards'],['气候动力学','climate dynamics'],['气候变率','climate variability'],
 ['生态学','ecology'],['生态系统服务','ecosystem services'],['城市生态','urban ecology'],
 ['医疗服务可及性','healthcare accessibility'],['公共卫生','public health'],['空间流行病学','spatial epidemiology'],
 ['工业地理','industrial geography'],['城市分析','urban analytics'],['地理计算','geocomputation'],
 ['产业网络','industrial networks'],['区域创新','regional innovation'],['知识溢出','knowledge spillovers'],
 ['演化经济地理','evolutionary economic geography'],['区域创新系统','regional innovation systems'],
 ['国际迁移','international migration'],['移民融合','immigrant integration'],['移民研究','migration studies'],
 ['人口研究','population studies'],['劳动力流动','labour mobility','labor mobility'],
 ['经济复杂性','economic complexity'],['科学社会学','sociology of science'],['科学技术研究','science and technology studies'],
 ['学术生涯','academic careers','scientific careers'],['合著网络','coauthorship networks','co-authorship networks'],
 ['引文分析','citation analysis'],['共被引分析','co-citation analysis'],['主题模型','topic modelling','topic modeling'],
 ['知识组合','knowledge combinations'],['知识流动','knowledge flows'],['科研资助','research funding'],
 ['科研评价','研究评价','research evaluation','research assessment'],['科学计量','quantitative science studies'],['引力模型','gravity model'],
 ['同伴效应','peer effects'],['科学合作','科研合作','学术合作'],['人才流动','人才迁移','talent mobility','skilled migration'],
 ['学者流动','科学家流动','科学家迁移','学术流动','科研人员流动','研究人员流动','学术迁移','researcher mobility','scientist mobility','academic mobility','scientific mobility'],
 ['城市集聚','urban concentration'],['空间不平等','spatial inequality'],['社会资本','social capital'],
 ['网络分析','network analysis'],['复杂系统','complex systems'],
 ['可持续转型','sustainability transitions'],['空间数据分析','spatial data analysis'],['城市计算','urban computing'],
 ['位置数据','location data'],['出行调查','travel surveys'],['链路预测','link prediction'],
 ['优先连接','preferential attachment'],['定量方法','quantitative methods'],['混合方法','mixed methods'],
 ['政治生态学','political ecology'],['生态保护','conservation'],['环境正义','environmental justice']
,
 ["邻近性","proximity"],
 ["专利","patents"],
 ["技术复杂性","technological complexity"],
 ["合作网络","collaboration networks"],
 ["生物技术","biotechnology"],
 ["时序网络","temporal networks"],
 ["性别研究","gender studies"],
 ["社会空间分异","socio-spatial differentiation"],
 ["移民网络","migrant networks"],
 ["区位选择","location choice"],
 ["绿色创新","green innovation"],
 ["生命历程","life course"],
 ["老龄化","ageing"],
 ["引文网络","citation networks"],
 ["聚类","clustering"],
 ["信息检索","information retrieval"],
 ["系统综述","systematic review"],
 ["共现网络","co-occurrence networks"],
 ["城市不平等","urban inequality"],
 ["纵向调查","longitudinal survey"],
 ["同质性","homophily"],
 ["参与式制图","participatory mapping"],
 ["众包地理信息","volunteered geographic information"],
 ["网络可视化","network visualization"],
 ["组织网络","organizational networks"],
 ["绅士化","gentrification"],
 ["粮食安全","food security"],
 ["农业地理","agricultural geography"],
 ["半导体","semiconductors"],
 ["创新融资","innovation financing"],
 ["水治理","water governance"],
 ["文献综述","literature review"],
 ["城市基础设施","urban infrastructure"],
 ["劳动地理","labour geography"],
 ["城市创新","urban innovation"],
 ["商标","trademarks"],
 ["住房政策","housing policy"],
 ["金融化","financialization"],
 ["比较研究","comparative research"],
 ["景观研究","landscape studies"],
 ["土地权利","land rights"],
 ["科研合作","scientific collaboration"],
 ["产业关联","industrial linkages"],
 ["生产率","productivity"],
 ["儿童与青年地理","geographies of children and youth"],
 ["参与式研究","participatory research"],
 ["人与动物","human–animal relations"],
 ["GPS轨迹","GPS traces"],["国际流动","international mobility"],["问卷调查","questionnaire survey"],["跨国公司","multinational corporations"],["断点回归","regression discontinuity"],["团队科学","team science"],
 ["路径选择","route choice"],
 ["社区参与","community engagement"],
 ["研究主题","research topics"],
 ["专利分析","patent analysis"],
 ["技术关联","technological relatedness"],
 ["毕业生流动","graduate mobility"],
 ["城市选择","city choice"],
 ["非正规经济","informal economy"],
 ["生计","livelihoods"],
 ["师承网络","mentorship networks"],
 ["产业转型","industrial transitions"],
 ["汽车产业","automotive industry"],
 ["医护人员","health professionals"],
 ["家庭生计","household livelihoods"],
 ["城市史","urban history"],
 ["日常生活","everyday life"],
 ["空间网络","spatial networks"],
 ["地理距离","geographic distance"],
 ["社交媒体","social media"],
 ["灾害地理","geography of hazards"],
 ["灾后恢复","disaster recovery"],
 ["外商直接投资","foreign direct investment"],
 ["空间聚类","spatial clustering"],
 ["兴趣点","points of interest"],
 ["机场","airports"],
 ["数据质量","data quality"],
 ["数据库覆盖","database coverage"],
 ["居住隔离","residential segregation"],
 ["社区研究","community studies"],
 ["居住偏好","residential preferences"],
 ["政策分析","policy analysis"],
 ["强迫迁移","forced migration"],
 ["城市绿地","urban green space"],
 ["空间公平","spatial equity"],
 ["职业流动","occupational mobility"],
 ["数字孪生","digital twins"],
 ["街景图像","street imagery"],
 ["步行访谈","walking interviews"],
 ["定性GIS","qualitative GIS"],
 ["地方感","sense of place"],
 ["研究方法","research methods"],
 ["信息技术","information technology"],
 ["通勤","commuting"],
 ["建成环境","built environment"],
 ["规划政策","planning policy"],
 ["创新扩散","diffusion of innovation"],
 ["文化产业","cultural industries"],
 ["生物医药","biomedicine"],
 ["空间回归","spatial regression"],
 ["聚类分析","cluster analysis"],
 ["社会不平等","social inequality"],
 ["儿童地理","children's geographies"],
 ["城市转型","urban transitions"],
 ["人地关系","human–environment relations"],
 ["准自然实验","quasi-natural experiment"],
 ["步行","walking"],
 ["规划教育","planning education"],
 ["高等教育","higher education"],
 ["城乡联系","urban–rural linkages"],
 ["创业","entrepreneurship"],
 ["科学地理","geography of science"],
 ["北极生态","Arctic ecology"],
 ["档案研究","archival research"],
 ["区域韧性","regional resilience"],
 ["产业结构","industrial structure"],
 ["主观幸福感","subjective well-being"],
 ["国家认同","national identity"],
 ["地方依恋","place attachment"],
 ["环境行为","environmental behaviour"],
 ["旅游地理","tourism geography"],
 ["结构方程模型","structural equation modelling"],
 ["交通可达性","transport accessibility"],
 ["食物地理","food geography"],
 ["环境教育","environmental education"],
 ["住房市场","housing markets"],
 ["信贷约束","credit constraints"],
 ["离散选择实验","discrete choice experiment"],
 ["蓝绿基础设施","blue-green infrastructure"],
 ["情景分析","scenario analysis"],
 ["环境暴露","environmental exposure"],
 ["人群移动","human movement"],
 ["水文建模","hydrological modelling"],
 ["社群发现","community detection","社区发现"],
 ["社会流动","social mobility"],
 ["人口普查","population census"],
 ["区域不平等","regional inequality"],
 ["生存分析","survival analysis"],
 ["创新管理","innovation management"],
 ["创意反馈","creative feedback"],
 ["在线实验","online experiments"],
 ["性别地理","gender geography"],
 ["逻辑回归","logistic regression"],
 ["建筑遗产","architectural heritage"],
 ["数字测绘","digital mapping"],
 ["建筑史","architectural history"],
 ["非正规住区","informal settlements"],
 ["气候变异","climate variability"],
 ["滞后分析","lag analysis"],
 ["医疗人力","health workforce"],
 ["光伏发电","solar photovoltaics"],
 ["植被生态","vegetation ecology"],
 ["城市增长","urban growth"],
 ["企业选址","firm location"],
 ["人力资本","human capital"],
 ["城市蔓延","urban sprawl"],
 ["城乡边缘区","urban fringe"],
 ["城市水文","urban hydrology"],
 ["雨水管理","stormwater management"],
 ["概率模型","probabilistic models"],
 ["零售地理","retail geography"],
 ["城市品牌","city branding"],
 ["河流水文","river hydrology"],
 ["极端事件","extreme events"],
 ["气候风险","climate risk"],
 ["夜间灯光","nighttime lights"],
 ["国际贸易","international trade"],
 ["公共空间","public space"],
 ["社会记忆","social memory"],
 ["空间模型","spatial modelling"],
 ["社会企业","social enterprise"],
 ["项目评估","programme evaluation"],
 ["人才集聚","talent concentration"],
 ["集聚经济","agglomeration economies"],
 ["元分析","meta-analysis"],
 ["海洋空间规划","marine spatial planning"],
 ["公众参与","public participation"],
 ["沿海治理","coastal governance"],
 ["住房改造","housing renovation"],
 ["焦点小组","focus groups"],
 ["知识地理","geography of knowledge"],
 ["信息传播","information diffusion"],
 ["边界研究","border studies"],
 ["空间治理","spatial governance"],
 ["城市形态","urban morphology"],
 ["空间测量","spatial measurement"],
 ["后殖民地理","postcolonial geography"],
 ["能源经济","energy economics"],
 ["环境风险","environmental risk"],
 ["时间序列","time series"],
 ["生态系统","ecosystems"],
 ["情景模拟","scenario modelling"]
];
const dictionary=new Map(entries.flatMap(row=>row.map(word=>[word.toLowerCase(),row])));
const equivalents=w=>{
 const row=dictionary.get(w.toLowerCase());
 // A study of skilled workers in general cannot answer a question about scientists.
 if(row?.[0]==='学者流动'||row?.[0]==='人才流动')return row;
 return [...(row||[]),...searchAliases(w)];
};
export function readingLabel(value,lang){
 if(lang==='zh'&&/[\u3400-\u9fff]/.test(value))return value;
 if(lang==='en'&&value==='文献计量')return 'bibliometrics';
 const row=dictionary.get(value.toLowerCase());
 if(row&&lang==='zh')return row[0];
 if(row&&lang==='en')return row.find(s=>/^[a-z]/i.test(s)&&!/[\u3400-\u9fff]/.test(s))||termLabel(value,lang);
 return searchAliases(value).length?termLabel(value,lang):value;
}
export function readingIdentity(p){
 // Job titles such as "Senior Researcher Mobility" are not research evidence.
 return fold([p.name,p.nameZh,p.institution,p.institutionEn,p.institutionZh,p.qsWorldSchool].filter(Boolean).join(' | '));
}
export function displayedTopics(p,lang){
 return [...new Set(scholarTopics(p,lang).map(t=>lang==='zh'?dictionary.get(t.toLowerCase())?.[0]||t:t))];
}
const secure=url=>{try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}};
export function attachReadings(people,packet){
 if(!Array.isArray(packet?.readings)||packet.version!==1||!/^\d{4}-\d{2}-\d{2}$/.test(packet.checked))throw Error('invalid_readings');
 const byId=new Map(people.map(p=>[p.id,p])),groups=new Map();
 for(const w of packet.readings){
  const p=byId.get(w?.id);
  if(!p||p.name!==w.name||!Number.isInteger(w.year)||w.year<1800||w.year>Number(packet.checked?.slice(0,4))||
     !Array.isArray(w.tags)||!w.tags.length||![w.title,w.question,w.approach,w.finding,...w.tags].every(v=>typeof v==='string'&&v.trim())||
     !secure(w.url)||!secure(w.source))continue;
  const works=groups.get(p.id)||[];
  if(!works.some(x=>x.url===w.url))works.push(w);
  groups.set(p.id,works);
 }
 return people.map(p=>groups.has(p.id)?{...p,readings:groups.get(p.id)}:p);
}
function expand(words){
 const index=words.flatMap(w=>[w,...equivalents(w)]);
 if(index.includes('学者流动'))index.push(...equivalents('人才流动'));
 return [...new Set(index.map(fold))];
}
export function researchIndex(p){
 const terms=[...(p.topics||[]),...(p.topicsEn||[])],extra=p.readings?.flatMap(w=>w.tags)||[];
 return expand([...terms,...extra]);
}
export function readingText(w){
 return [w.title,w.question,w.approach,w.finding,w.year,...expand(w.tags)].map(fold).join(' ');
}
export function queryTerms(value){
 const q=fold(value);
 if(!q)return [];
 if(equivalents(q).length)return [[...new Set([q,...equivalents(q).map(fold)])]];
 const chunks=q.split(/[，,、;；\s]+/).filter(Boolean);
 return chunks.map(c=>[...new Set([c,...equivalents(c)].map(fold))]);
}
export function hasWords(text,words){
 return words.every(aliases=>aliases.some(word=>word==='gis'?gisTerm.test(text):
  word==='ergm'?/(?:^|[^a-z])(?:s?t|w)?ergm(?:s)?(?![a-z])/i.test(text):
  /^[a-z]{1,2}$/.test(word)?new RegExp('(?:^|[^a-z])'+word+'(?![a-z])').test(text):text.includes(word)));
}
export function readingFor(row,words,interests=[]){
 if(!row.works.length)return null;
 // When a topic matches only the directory description, do not present an
 // unrelated article as the result. Identity terms may accompany article terms.
 const needed=words.filter(aliases=>!hasWords(row.who,[aliases]));
 let pick=null,score=-1;
 for(const work of row.works){
  if(!hasWords(work.index,needed))continue;
  const shared=interests.filter(k=>hasWords(work.index,queryTerms(k))).length;
  if(shared>score){score=shared;pick=work.item;}
 }
 return pick;
}
export function indexPapers(p){
 return (p.readings||[]).map(item=>({item,index:readingText(item)}));
}
export function articleSearch(p){
 // Query only public identity and affiliation. No profile, filters or private notes.
 const query=[p.name,p.institutionEn||p.institution].filter(Boolean).map(v=>'"'+v.replaceAll('"','')+'"').join(' ');
 return 'https://scholar.google.com/scholar?q='+encodeURIComponent(query);
}
const key=t=>dictionary.get(t.toLowerCase())?.[0]||canonicalTerm(t);
export function readingType(w,lang){
 const names={report:['研究报告','Report'],working:['工作论文','Working paper'],conference:['会议论文','Conference paper'],
  preprint:['预印本','Preprint'],commentary:['学术评论','Commentary']};
 return (Object.hasOwn(names,w.type)?names[w.type]:['论文选读','Paper'])[lang==='en'?1:0];
}
export function relatedReadings(p,people,limit=3,preferred=null){
 // Give the work the reader opened priority over other interests of the same author.
 const focus=new Set((preferred?.tags||[]).map(key));
 const tags=a=>[...(a.topics||[]),...(a.topicsEn||[]),...(a.readings||[]).flatMap(w=>w.tags)];
 const mine=new Set(tags(p).map(key)),urls=new Set((p.readings||[]).map(w=>w.url));
 if(!mine.size)return [];
 const rows=[];
 for(const author of people){
  if(author.id===p.id||!author.readings||fold(author.name)===fold(p.name))continue;
  for(const article of author.readings){
   if(urls.has(article.url))continue;
   const shared=[...new Set(article.tags.filter(tag=>mine.has(key(tag))))];
   if(shared.length){
    const relevance=tag=>Number(focus.has(key(tag)));
    shared.sort((a,b)=>relevance(b)-relevance(a));
    rows.push({author,article,shared,overlap:shared.filter(relevance).length});
   }
  }
 }
 const seen=new Set();
 return rows.sort((a,b)=>b.overlap-a.overlap||b.shared.length-a.shared.length||b.article.year-a.article.year)
  .filter(r=>!seen.has(r.author.id)&&seen.add(r.author.id)).slice(0,limit);
}
