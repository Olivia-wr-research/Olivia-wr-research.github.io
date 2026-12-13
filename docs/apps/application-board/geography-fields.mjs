// Browsing facets, not a hierarchy of appointments. A topic can supply evidence
// for several fields. Apply each rule to one original tag at a time, before any
// profile matching or synonym expansion. No inference from school or job title.
function branch(id,zh,en,pattern,aliases=[]){return {id,zh,en,pattern,aliases};}
function field(id,zh,en,pattern,aliases,branches){
 return {...branch(id,zh,en,pattern,aliases),branches};
}
export const fields=[
 field('physical','自然地理学','Physical geography',/自然地理|physical geograph|physiograph/,['自然地理'],[
  branch('landforms','地貌与地表过程','Geomorphology',/风沙过程|沙丘|地史|河演化|地貌|地表过程|侵蚀|风化|河谷|泥沙|沉积|岩溶|滑坡|地形演化|geomorph|landscape (?:evolution|dynamics)|erosion|karst|sediment|landslide|earth surface processes|weathering/,['地貌','地貌学','地表过程']),
  branch('climate','气候与大气','Climate & atmosphere',/气象|极端天气|大气(?:环流|科学|物理|化学|过程|动力|模式)|气候(?:学|模式|系统|变化归因|变率|模拟|动力|建模|极端|重建|过程|预测|特征|反馈|科学|$)|^(?:城市|北极|全球|区域|古)?气候变化$|climatolog|^(?:urban |global |regional |polar |arctic )?climate(?: change)?$|hurricane|tornado|thunderstorm|land climate|climate land|climate futures|atmospheric|meteorolog|climate (?:scien|dynamic|model|system|extreme|variab|forecast|projection|feedback|prediction|change attribution)|weather (?:event|forecast|extreme)|extreme weather|severe weather|hydroclimat|heat wave|heatwave/,['气候学','气象学','climatology','meteorology']),
  branch('water','水文与河湖','Hydrology & rivers',/水文|湖泊|湖沼|河流(?!政治|治理|政策)|河道|流域过程|地下水|洪水|径流|水循环|terrestrial water|hydrolog|hydroclimat|limnolog|fluvial|groundwater|hydrograph|river (?:science|process|system|flood|flow|delta|hydraulic|dynamic|basin)|^rivers?$|floodplain|runoff|freshwater|catchment|water cycle/,['水文','水文学','hydrology']),
  branch('ice','冰冻圈与极地','Cryosphere & polar regions',/冰川|冰盖|冰下|冰原|冰架|冰冻圈|冰缘|冰雪|积雪|冻土|海冰(?!地缘政治)|极地(?!缘政治|政治|治理)|glaci|cryospher|ice (?:cap|sheet|core|stream|shelf)|sea ice|permafrost|ice cover|^snow$|snowpack|snow hydrology|polar (?:science|climate|region|geograph)|antarctic (?:ice|climate)/,['冰冻圈','冰川学','glaciology','cryosphere']),
  branch('bio','生物地理与生态','Biogeography & ecology',/生物地理|生物多样性|生态连通性|景观格局|生态地理|植被|湿地|泥炭|植物地理|植物传播|生态系统(?!治理|服务)|^(?:生态学|生态过程|生态地理)|(?:景观|森林|草地|植物|热带|古|湿地|淡水|海洋|火|陆地|宏观|恢复)生态|biogeograph|biodiversity|vegetation|wetland|peatland|ecosystem (?:ecology|process|dynamics)|^ecology$|^ecological geography$|(?:landscape|forest|grassland|plant|tropical|marine|coastal|fire|freshwater|restoration) ecology|macroecolog|pala?eo ?ecol|tropical forests|population ecology|global change ecology|ecological forecasting|landscape change|wildlife management|geoecolog/,['生物地理学','生物地理','biogeography']),
  branch('soil','土壤与地球化学','Soils & geochemistry',/土壤|成土|地球化学|碳循环|养分循环|土层|\bsoils?\b|pedolog|geochem|carbon (?:cycl|flux|budget|balance)|nutrient cycl|biogeoscience/,['土壤地理','土壤地理学','土壤学','soil geography']),
  branch('coastal','海岸与海洋','Coasts & oceans',/沿海沙丘|海岸(?:地貌|带|过程|侵蚀|动力|生态)|海洋(?:动力|环流|学|地理$|地质|生态|生物|沉积)|海平面|潮汐|珊瑚礁|oceanograph|ocean (?:current|circulation|dynamic|climate|ecosystem)|coastal (?:geomorph|process|dynamics|change|geology|ecology|erosion)|^coasts?$|sea level|coral reef|tidal/,['海洋地理','海岸地理','海洋地理学','oceanography']),
  branch('past','第四纪与古环境','Quaternary & palaeoenvironments',/第四纪|古气候|古生态|古环境|古海洋|全新世|更新世|古地理|quaternary|pala?eo ?(?:environ|geograph|ecol|climat|ocean)|holocene|pleistocene|past climate/,['第四纪','古地理学','古环境','quaternary science'])
 ]),
 field('gis','GIS 与地图学','GIS & cartography',/地理信息|地理空间|地学信息|空间决策支持|地理界面|地理技术|geomatique|spatial data$|geomarketing|geodesign|geoinformation|geodemographics|空间科学|\b(?:q|arc|post|web|pp|p)?gis(?:cience|ci|ystems?)?\b|geoinformatic|geo informatic|geographic(?:al)? information|geospatial|spatial science/,['地理信息','GIS 与空间分析','地理信息科学（GIS）','GIS','GIScience','地理信息科学','geographic information science','geographical information science'],[
  branch('systems','地理信息系统','GIS & GIScience',/地理信息|\b(?:q|arc|post|web|pp|p)?gis(?:cience|ci|ystems?)?\b|geographic(?:al)? information|geoinformatic|geo informatic/,['geographic information systems','geographical information systems']),
  branch('maps','地图学与可视化','Cartography & visualization',/地图学|地图制|制图|地图设|地理可视化|空间可视化|地图史|cartograph|\bmapping\b(?! (?:review|the literature))|map (?:design|production|projection)|geo ?visua|spatial visua|web map/,['地图学','制图','制图学','cartography']),
  branch('spatial','空间分析与统计','Spatial analysis & statistics',/空间(?:分析|定量|统计|计量|回归|模型|建模|模拟|优化|网络分析|模式识别|聚类|自相关|数据分析)|时空(?:分析|模型|建模|统计|数据分析)|地统计|空间流行病|地形定量分析|spatial (?:analy|statistic|econometric|model|simulation|optim|network analysis|epidemiology|autocorrelation|interaction)|geostatistic|spatiotemporal (?:model|analy|statistic)/,['空间分析与建模','空间统计学','geostatistics']),
  branch('computing','地理计算与 GeoAI','Geocomputation & GeoAI',/地理计算|计算地理|地理空间计算|地理人工智能|地理(?:大数据|数据科学)|空间(?:计算|数据科学|数据挖掘|大数据)|时空(?:大数据|数据挖掘)|城市计算|geo ?ai\b|geocomput|computational geography|spatial (?:comput|data science|data mining|ai|big data)|geographic(?:al)? data science|urban computing|geographic(?:al)? artificial intelligence/,['地理计算','计算地理学','geocomputation']),
  branch('participatory','参与式 GIS 与空间众包','Participatory GIS & crowdsourcing',/参与式(?:制图|地图|gis)|公众参与地理信息|空间众包|志愿地理信息|participatory (?:gis|mapping)|volunteered geographic|\bvgi\b|crowdsourced (?:mapping|geographic)|\bppgis\b/)
 ]),
 field('remote','遥感与测绘','Remote sensing & surveying',/遥感|测绘|remote sensing|geomatics/,['测绘科学'],[
  branch('sensing','遥感与对地观测','Earth observation',/遥感|对地观测|地球观测|卫星(?:影像|图像|观测|雷达|数据)|卫星反演|高光谱|多光谱|合成孔径雷达|remote sensing|earth observation|satellite (?:imag|radar|data|observation)|hyperspectral|multispectral|synthetic aperture radar|\binsar\b|\blandsat\b/,['遥感','遥感科学','遥感与地球观测','RS','remote sensing','对地观测','地球观测','遥感科学与技术']),
  branch('lidar','摄影测量与激光雷达','Photogrammetry & LiDAR',/摄影测量|激光雷达|激光扫描|无人机|点云|lidar|laser scann|photogrammet|\buavs?\b|drone (?:survey|imag|mapping)|point cloud/,['摄影测量','激光雷达']),
  branch('survey','大地测量与导航','Geodesy & navigation',/大地测量|测绘|卫星导航|卫星定位|导航定位|工程测量|geodesy|geomatique|geodetic|geomatics|satellite navigation|\bgnss\b|gps positioning|land surveying/,['测绘','测绘学','geodesy'])
 ]),
 field('human','人文地理学','Human geography',/人文地理|human geograph|humanistic geograph/,['人文地理'],[
  branch('economic','经济与创新地理','Economic & innovation geography',/经济地理|经济空间|经济全球化|区域经济|产业|创新地理|创新网络|金融地理|劳动地理|全球价值链|生产网络|经济发展|经济复杂性|经济集聚|工业地理|劳动力市场|经济区位|商业地理|经济网络|economics of innovation|labou?r (?:studies|economics)|spatial competition|development economics|economic geograph|economic development|regional econom|spatial econom(?:y|ics)|urban econom|industrial geograph|agglomeration|innovation (?:geograph|network|system)|geography of innovation|financial geograph|global (?:production|value)|labou?r (?:market|geograph)|industrial (?:cluster|development|location)|retail geograph/,['经济地理','经济地理学','economic geography']),
  branch('population','人口与迁移','Population & migration',/人口|移民|难民|学生流动|青年迁移|人才(?:地理|流动|迁移)|学者流动|劳动力迁移|跨国迁移|迁移流动|城市迁移|生育|老龄化|diaspora|demograph|^population$|population (?:geograph|studies|ageing|aging|change)|(?<!animal |bird |fish |avian |species |plant )\b(?:im|e)?migration\b|\bmigrants?\b|refugee|asylum|fertility|residential mobility|academic mobility|talent mobility|human mobility/,['人口地理学','人口地理','population geography']),
  branch('social','社会与文化地理','Social & cultural geography',/社会地理|文化地理|声音地理|动物地理|多物种地理|舞蹈地理|地理人文|公民身份|法律地理|geohumanities|citizenship|人类生态学|welfare geograph|digital geograph|cultural memory|geographies sociales|youth geograph|critical global geograph|legal geography|社会空间|性别|女性主义|女权|族群|种族|社会正义|阶层|社会不平等|空间不平等|情感地理|地方感|社会运动|身份认同|儿童地理|宗教地理|社会隔离|social geograph|cultural geograph|feminis|gender|race and|racism|racial|queer|social (?:justice|movement|inclusion|exclusion|inequal)|segregation|inequalit|sense of place|place identity|children.s geograph|black geograph|indigenous|ethnicity|socio spatial|emotional geograph/,['社会文化地理','社会文化地理学']),
  branch('politics','政治地理与政治生态','Political geography & ecology',/政治地理|政治生态|政治经济|地缘政治|环境政治|边界研究|领土|殖民|战争与冲突|geopolitic|political (?:geograph|ecolog|economy)|border (?:stud|politic)|territoriality|colonial|electoral geograph|state power/,['政治地理学','政治地理','political geography']),
  branch('historical','历史地理','Historical geography',/历史地理|环境史|城市史|地理学史|地图史|historical geograph|environmental history|urban history|history of geograph/,['历史地理学']),
  branch('health','健康与医学地理','Health & medical geography',/健康地理|医学地理|卫生地理|健康不平等|健康差异|医疗可达性|health geograph|geograph(?:y|ies) of health|medical geography|health (?:inequal|disparit|care access|and place)/,['健康地理学','医学地理学','医疗地理']),
  branch('tourism','旅游与休闲','Tourism & leisure',/旅游|休闲地理|tourism|tourist|leisure geograph/,['旅游地理','旅游地理学','tourism geography']),
  branch('development','发展与全球化','Development & globalization',/发展地理|国际发展|全球南方|全球化|发展合作|包容性发展|贫困|生计|发展研究|不平衡发展|global development|development geograph|development studies|international development|global south|globali[sz]ation|poverty|livelihood|uneven development/,['发展地理学']),
  branch('urbanHuman','城市与乡村地理','Urban & rural geography',/城市地理|乡村地理|农业地理|交通地理|聚落地理|城市社会|城镇化|城市化|(?:urban|rural|agricultural|transport|settlement) geograph|urban sociology|urbani[sz]ation|urban studies/)
 ]),
 field('regional','区域与城乡规划','Regions & planning',/区域地理|区域研究|岛屿研究|island studies|regional geograph|regional studies|^planning$/,['区域地理','区域地理学','区域与城市','城乡规划学','regional geography'],[
  branch('urban','城市地理与城市研究','Urban geography & studies',/城市(?!气候|水文|热岛|生态|遥感)|城镇化|都市|社区发展|绅士化|\burban\b(?! (?:climate|heat|hydrolog|ecolog|remote sensing))|\bcities\b|\bcity\b|urbani[sz]ation|metropolitan|gentrification|community development/,['城市地理学','城市地理','urban geography']),
  branch('planning','城乡与空间规划','Urban & spatial planning',/规划|城市设计|建成环境|planning|urban design|built environment|landscape architecture/,['城乡规划','国土空间规划','城市规划学']),
  branch('regionalDevelopment','区域发展与区域研究','Regional development & studies',/区域(?:经济|增长|研究|发展|地理|规划|创新|韧性|政策)|地方发展|区域差异|regional (?:geograph|econom|development|policy|studies|planning|innovation|science|resilience)|local development|regional inequality|area studies/,['区域科学','区域发展']),
  branch('rural','农业与乡村','Agriculture & rural areas',/农业|乡村|农村|城乡关系|食物系统|食品系统|粮食|农户|农地|rural|agricultur|farming|agrarian|food insecurity|food justice|rice cropping systems|peasant economy|food (?:system|security|geograph)|agroecolog/,['乡村地理','乡村地理学','农业地理学','rural geography']),
  branch('transport','交通与出行','Transport & mobility',/交通|出行|通勤|可达性|物流|步行|骑行|路网|traffic engineering|(?<!reactive |sediment |mass |nutrient |ocean |pollutant |heat |moisture |atmospheric )\btransport(?:ation)?\b(?! of (?:sediment|water|carbon|pollutants))|commuting|railway infrastructure|port development|passenger mobility|pedestrian navigation|everyday mobility|travel behavio|urban mobility|accessibility|^cycling$|\bcycling planning|walkability|walking|logistics|public transit/,['交通地理','交通地理学','transport geography']),
  branch('housing','住房与房地产','Housing & real estate',/住房|住区|居住|房价|房地产|housing|real estate|residential|neighbou?rhood|gentrification/)
 ]),
 field('environment','资源与环境','Resources & environment',/资源环境|环境生命周期|环境风险|环境化学|environmental (?:risk|chemistry|genomics|systems science)|环境地理|环境科学|环境变化|环境韧性|自然资源|人类世|人地关系|环境研究|环境保护|人与环境|geographie de l.environnement|environmental (?:change|geograph|studies|science|management|protection)|natural resources|human environment|anthropocene|^environment$/,['环境地理','环境地理学','资源环境','资源地理学','environmental geography'],[
  branch('land','土地利用与资源管理','Land use & resources',/土地|国土|资源(?:治理|管理|开发|利用|保护|评估)|矿产资源|采矿|资源开采|land ownership|spatial governance|land (?:use|cover|management|tenure|change|system|policy|rights)|resource (?:use|management|governance|extraction)|mining geograph|extractivism|deforestation/,['土地科学','土地资源管理']),
  branch('waterResources','水资源与水治理','Water resources & governance',/水资源|水治理|用水|水安全|水管理|水政治|流域治理|流域管理|water (?:resources|governance|politics|management|security|justice|policy|supply|scarcity)|river politics|basin management/,['水资源']),
  branch('hazards','自然灾害与风险','Hazards & risk',/灾害|灾后|灾难|洪水|水灾|洪灾|干旱|滑坡|泥石流|地震|野火|风暴潮|极端天气|防灾|hurricane|tornado|thunderstorm|extreme events|hazard|disaster|flood|drought|earthquake|landslide|wildfire|extreme weather|storm surge/,['灾害地理','自然灾害','灾害地理学']),
  branch('adaptation','气候变化与适应','Climate change & adaptation',/气候变化|气候适应|气候政策|气候风险|气候韧性|气候治理|气候正义|气候金融|climate (?:communication|economics|and society)|climate (?:change|risk|governance|adaptation|justice|resilience|policy|mitigation|finance|action)/,['气候适应']),
  branch('conservation','生态保护与修复','Conservation & restoration',/生态(?:保护|恢复|修复|系统服务|安全)|生物多样性|再野化|自然保护|保护区|野生动物保护|保护地治理|山地保护|rewilding|景观生态|城市生态|绿色基础设施|自然解决方案|biodiversity|conservation|ecosystem services|ecological restoration|protected areas|landscape ecology|urban ecology|green infrastructure|nature based solution/,['生态保护']),
  branch('governance','环境治理与人地关系','Environment & society',/人地关系|人与环境|海洋治理|景观治理|环境(?:政治|治理|伦理|知识|与发展经济|正义|经济|社会|政策|史|管理|公平)|政治生态|environmental (?:social science|conflict|and territorial)|environment (?:and|&) (?:society|development)|development and environment|subsurface and society|environmental (?:governance|justice|policy|econom|politic|history|sociology|management)|political ecology|human environment|nature society/,['人地关系']),
  branch('pollution','污染与环境暴露','Pollution & exposure',/污染|环境暴露|空气质量|水质|废弃物|废水|微塑料|pollution|contaminant|water quality|air quality|environmental exposure|waste management|microplastic|wastewater/,['环境污染']),
  branch('energy','能源与可持续发展','Energy & sustainability',/能源|低碳|碳排放|减排|脱碳|碳足迹|碳金融|公正转型|净零|可持续|可再生|energy (?:policy|transition|system|geograph|justice|security)|energy (?:efficiency|networks)|carbon neutrality|low carbon development|recycling|去增长|renewable|sustainab|decarbon|net zero|carbon emission|wind power/,['能源地理','可持续发展'])
 ]),
 field('earth','地球系统科学','Earth systems',/地球系统|地球科学|地学过程|land climate interactions|climate land|geosphere|planetary science|earth system|earth science|geoscience/,['地球科学','地球系统','earth system science'],[
  branch('geology','地质与构造','Geology & tectonics',/地质|地层|岩石|断层|构造地|板块构造|矿物|火山|地球年代|magmatic processes|crustal evolution|geomaterials|geolog(?!istic)|stratigraph|petrolog|tectonic|volcan|rock mechanics|mineralog|geochronolog|fault slip/,['地质学','geology']),
  branch('geophysics','地球物理','Geophysics',/地球物理|地震|地球动力|地球内部|geophys|seism|geodynam|earthquake/,['地球物理学']),
  branch('cycles','地球化学与元素循环','Geochemistry & cycles',/地球化学|元素循环|碳循环|氮循环|同位素|碳收支|geochem|biogeoscience|isotop|carbon (?:cycle|budget|flux)|nitrogen cycle/,['地球化学','生物地球化学']),
  branch('interactions','气候与地球系统','Climate & Earth system processes',/地球系统|陆气|海气|地表过程|海洋环流|气候动力|古气候|海平面|地球环境|earth system|earth surface processes|ocean circulation|climate dynamics|pala?eoclim|land atmosphere|sea level/)
 ]),
 field('cross','交叉研究','Interdisciplinary',/跨学科|interdisciplinary/,['跨学科'],[
  branch('networks','网络与复杂系统','Networks & complexity',/网络(?:科学|分析|模型|演化|动力)|复杂网络|社会网络|知识网络|创新网络|合作网络|复杂系统|网络地理|network (?:science|analysis|dynamics|model)|(?:knowledge|complex|social|collaboration|innovation) network|complex systems/),
  branch('science','科学学与创新研究','Science & innovation studies',/科学计量|文献计量|科学学|科研(?:评价|资助|合作)|学者流动|创新研究|创新政策|知识生产|科学评价|^innovation$|sociology of science|science and evaluation studies|scientometric|bibliometric|science of science|science (?:studies|policy)|research (?:evaluation|assessment|funding)|innovation (?:studies|policy)|academic mobility/,['科学学与科学计量']),
  branch('digital','计算与数据科学','Computing & data science',/计算社会科学|机器学习|深度学习|数据科学|人工智能|大数据|数据挖掘|文本分析|machine learning|deep learning|artificial intelligence|data science|agent based model|data analytics|computational social|big data|data mining|computer vision|\bgeoai\b/),
  branch('design','建筑与景观','Architecture & landscape',/建筑|景观设计|风景园林|城市设计|architecture|architectural|landscape design|urban design/),
  branch('heritage','遗产与地理考古','Heritage & geoarchaeology',/文化遗产|建成遗产|遗产科学|地理考古|考古地理|地质考古|landscape archaeolog|geoarchaeolog|heritage/),
  branch('publicHealth','公共卫生与环境健康','Public & environmental health',/流行病|公共卫生|疾病传播|环境健康|行星健康|同一健康|气候与健康|planetary health|climate and health|population health|one health|epidemiolog|public health|environmental health|disease (?:diffusion|spread)/,['公共卫生','环境健康','流行病学']),
  branch('education','地理教育','Geography education',/地理教育|地理教学|地理学教育|gis 教育|教育地理|geograph(?:y|ical) education|geography teaching|gis education/)
 ])
];

const normalize=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[‐‑–—-]+/g,' ').replace(/\s+/g,' ').trim();
const keys=new Map();
for(const f of fields){
 for(const b of [f,...f.branches]){
  for(const term of [b.zh,b.en,...b.aliases]){
   const key=normalize(term);
   if(!keys.has(key))keys.set(key,b.id);
  }
 }
}
export const fieldQuery=term=>keys.get(normalize(term));
export const fieldName=(entry,lang)=>lang==='en'?entry.en:entry.zh;
const byTag=new Map();
function tagFields(term){
 const tag=normalize(term);
 if(byTag.has(tag))return byTag.get(tag);
 const result=[];
 for(const f of fields){
  const children=f.branches.filter(b=>b.pattern.test(tag));
  if(children.length||f.pattern.test(tag))result.push(f.id,...children.map(b=>b.id));
 }
 byTag.set(tag,result);
 return result;
}
export function classify(p){
 // Explicit interests take precedence. Use paper evidence only for profiles
 // without a topic list and label it as such in the directory.
 const tagged=[...p.topics||[],...p.topicsEn||[]].filter(Boolean);
 const topics=tagged.length?tagged:[...p.period?.recent||[],...p.period?.earlier||[],...(p.readings||[]).flatMap(w=>w.tags||[])];
 const result=new Map();
 for(const topic of topics){
  if(typeof topic!=='string'||!topic.trim())continue;
  for(const id of tagFields(topic))if(!result.has(id))result.set(id,topic);
 }
 return result;
}
export function fieldCounts(rows){
 const totals=new Map([['all',rows.length]]);
 for(const {areas} of rows)for(const id of areas.keys())totals.set(id,(totals.get(id)||0)+1);
 return totals;
}

// A broad browse starts with several fields and schools, not one prolific
// department. Keep the rest of the order and never repeat a joint profile.
export function mixFields(rows,groups){
 const queues=groups.map(({id})=>rows.filter(r=>r.areas.has(id)));
 const seen=new Set(),schools=new Set();
 for(let turn=0;turn<5;turn++){
  for(const queue of queues){
   const row=queue.find(r=>!seen.has(r)&&!schools.has(r.p.institutionZh||r.p.institutionEn))||
    queue.find(r=>!seen.has(r));
   if(!row)continue;
   seen.add(row);
   schools.add(row.p.institutionZh||row.p.institutionEn);
  }
 }
 return [...seen,...rows.filter(r=>!seen.has(r))];
}
