// Loaded only with the people directory. Evidence is for university affiliations,
// not doctoral supervision, funding, employment type or an advertised place.
const checked='2026-12-13';
const schools={
 uu:["乌得勒支大学","Utrecht University","荷兰","Netherlands","人文地理与空间规划系","Human Geography and Spatial Planning"],
 uzh:["苏黎世大学","University of Zurich","瑞士","Switzerland","地理系","Department of Geography"],
 lu:["隆德大学","Lund University","瑞典","Sweden","人文地理系","Department of Human Geography","https://www.keg.lu.se/en/research/core-academic-staff"],
 uh:["赫尔辛基大学","University of Helsinki","芬兰","Finland","地球科学与地理系","Department of Geosciences and Geography"],
 uv:["维也纳大学","University of Vienna","奥地利","Austria","地理与区域研究系","Department of Geography and Regional Research"],
 ub:["伯尔尼大学","University of Bern","瑞士","Switzerland","地理研究所","Institute of Geography"],
 uc:["科隆大学","University of Cologne","德国","Germany","地理研究所","Institute of Geography"],
 kiel:["基尔大学","Kiel University","德国","Germany","地理研究所","Institute of Geography"],
 ucf:["科隆大学","University of Cologne","德国","Germany","经济与社会地理研究所","Institute of Economic and Social Geography"]
};
// Source-specific titles and research tags. The discipline is a browsing facet.
const additions=[
 ["uu","Carolina Castaldi","创新地理教授","Chair in Geography of Innovation","创新地理,知识产权,区域发展","Geography of innovation,Intellectual property,Regional development","人文地理","https://www.uu.nl/staff/CCastaldi"],
 ["uu","Ron Boschma","区域经济学教授","Professor of Regional Economics","演化经济地理,区域韧性,创新地理","Evolutionary economic geography,Regional resilience,Innovation geography","人文地理","https://www.uu.nl/staff/RABoschma"],
 ["uu","Andrea Morrison","经济地理副教授","Associate Professor in Economic Geography","知识网络,创新地理,技术变迁","Knowledge networks,Geography of innovation,Technological change","人文地理","https://www.uu.nl/staff/AMorrison/Contact"],
 ["uu","Dick Ettema","城市可达性与社会包容教授","Professor of Urban Accessibility and Social Inclusion","交通地理,出行行为,城市可达性","Transport geography,Travel behaviour,Urban accessibility","人文地理","https://www.uu.nl/staff/DFEttema"],
 ["uu","Edwin Buitelaar","土地与房地产开发教授兼系主任","Professor of Land and Real Estate Development and Head of Department","土地开发,房地产,城市规划","Land development,Real estate,Urban planning","人文地理","https://www.uu.nl/staff/EBuitelaar"],
 ["uu","Niki Frantzeskaki","区域与大都市治理及规划教授","Chair Professor of Regional and Metropolitan Governance and Planning","都市治理,空间规划,城市可持续转型","Metropolitan governance,Spatial planning,Urban sustainability transitions","人文地理","https://www.uu.nl/staff/NFrantzeskaki"],
 ["uu","Bas Spierings","城市地理副教授","Associate Professor in Urban Geography","消费地理,商业绅士化,公共空间","Geographies of consumption,Commercial gentrification,Public space","人文地理","https://www.uu.nl/staff/BSpierings"],
 ["uu","Femke van Noorloos","国际发展研究副教授","Associate Professor of International Development Studies","迁移,城市住房,土地治理","Migration,Urban housing,Land governance","人文地理","https://www.uu.nl/staff/HJvanNoorloos"],
 ["uzh","Christian Berndt","经济地理教授","Professor of Economic Geography","经济地理","Economic geography","人文地理","https://www.geo.uzh.ch/en/department/Staff/christianberndt.html"],
 ["uzh","Sara Irina Fabrikant","地理信息可视化与分析教授","Professor, Geographic Information Visualization and Analysis","地理信息可视化,空间分析","Geographic visualization,Spatial analysis","地理信息科学","https://www.geo.uzh.ch/en/department/Staff/sarafabrikant.html"],
 ["uzh","Hanna Hilbrandt","社会地理与城市研究副教授","Associate Professor in Social Geography and Urban Studies","住房,城市发展,社会边缘化","Housing,Urban development,Marginalization","人文地理","https://www.geo.uzh.ch/en/units/surb/staff/hannahilbrandt"],
 ["uzh","Karin Schwiter","劳动地理教授","Professor, Labour Geography","劳动地理,性别与流动,就业不平等","Labour geography,Gender and mobility,Work inequalities","人文地理","https://www.geo.uzh.ch/en/department/Staff/karinschwiter"],
 ["uzh","Ross Purves","地理计算教授","Professor, Geocomputation","地理计算,空间推理,地理偏差","Geocomputation,Spatial reasoning,Geographic bias","地理信息科学","https://www.geo.uzh.ch/en/department/Staff/rosspurves"],
 ["uzh","Jan Seibert","水文与气候教授","Professor, Hydrology and Climate","水文学,气候","Hydrology,Climate","自然地理","https://www.geo.uzh.ch/en/department/Staff/janseibert"],
 ["uzh","Christian Huggel","环境与气候教授","Professor, Environment and Climate","山地气候变化,灾害风险,气候适应","Mountain climate change,Hazards and risk,Adaptation","环境地理","https://www.geo.uzh.ch/en/department/Staff/christianhuggel.html"],
 ["uzh","Benedikt Korf","政治地理教授","Professor, Political Geography","政治地理,领土与边疆,发展地理","Political geography,Territory and frontiers,Development geography","人文地理","https://geo.uzh.ch/en/units/pgg/staff/benediktkorf"],
 ["uzh","Esra Suel","城市分析教授","Professor, Urban Analytics","城市分析,交通与能源转型,城市变迁","Urban analytics,Transport and energy transitions,Urban change","地理信息科学","https://www.geo.uzh.ch/en/department/Staff/suelesra"],
 ["uzh","Andreas Vieli","冰川学与地貌动力学教授","Professor, Glaciology and Geomorphodynamics","冰川动力学,地貌过程","Glacier dynamics,Geomorphodynamics","自然地理","https://www.geo.uzh.ch/en/department/Staff/andreasvieli.html"],
 ["uzh","Norman Backhaus","空间、自然与社会研究教授","Professor, Space Nature and Society","空间占用,自然保护,可持续发展","Spatial appropriation,Conservation,Sustainable development","人文地理","https://www.geo.uzh.ch/en/department/Staff/normanbackhaus.html"],
 ["uzh","Michael W.I. Schmidt","自然地理教授","Professor of Physical Geography","土壤,气候变化减缓","Soils,Climate mitigation","自然地理","https://www.geo.uzh.ch/en/department/Staff/michaelwischmidt.html"],
 ["uh","Tuuli Toivonen","地理信息学教授，数字地理实验室负责人","Professor of Geoinformatics, Digital Geography Lab lead","地理信息学,数字地理","Geoinformatics,Digital geography","地理信息科学","https://researchportal.helsinki.fi/fi/persons/tuuli-toivonen/"],
 ["uh","Mari Kaarina Vaattovaara","城市地理教授","Professor of Urban Geography","城市地理,社会经济地理","Urban geography,Social and economic geography","人文地理","https://researchportal.helsinki.fi/en/persons/mari-kaarina-vaattovaara/"],
 ["uh","Miska Luoto","教授","Professor","北极植被,遥感与空间建模,古气候机器学习","Arctic vegetation,Remote sensing and GIS,Machine learning in palaeoclimatology","自然地理","https://researchportal.helsinki.fi/fi/persons/miska-luoto/"],
 ["uh","Petteri Muukkonen","大学高级讲师","Senior University Lecturer","福祉地理,教育地理","Geographies of well-being,Geographies of education","人文地理","https://researchportal.helsinki.fi/en/persons/petteri-muukkonen/"],
 ["uv","Michaela Trippl","经济地理教授、研究组负责人","Professor of Economic Geography, Group Head","经济地理","Economic geography","人文地理","https://geographie.univie.ac.at/en/working-groups/economic-geography/team"],
 ["uv","Yvonne Franz","高级讲师、博士后研究人员","Senior Lecturer and Postdoctoral Researcher","城市更新,社区发展,绅士化","Urban regeneration,Neighbourhood development,Gentrification","人文地理","https://geography.univie.ac.at/en/working-groups/urban-studies/team/franz-yvonne/"],
 ["uc","Javier Revilla Diez","人文地理教授、经济地理与全球南方研究组负责人","Professor of Human Geography, Group Head","区域创新系统,全球生产网络,区域劳动力市场","Regional innovation systems,Global production networks,Regional labour markets","人文地理","https://geographie.uni-koeln.de/en/research/working-groups/economic-geography-and-global-south/team/javier-revilla-diez"],
 ["ucf","Martina Fuchs","教授","Professor","跨国企业,全球价值链,区域可持续性","Transnational companies,Global value chains,Regional sustainability","人文地理","https://wiso.uni-koeln.de/en/research/professors/professors-a-to-z/prof-dr-martina-fuchs"],
 ["kiel","Robert Hassink","经济地理教授","Professor of Economic Geography","演化经济地理,产业转型,区域创新","Evolutionary economic geography,Industrial change,Regional innovation","人文地理","https://www.uni-kiel.de/experts/index.php?eid=321&pr=1"],
 ["ub","Heike Mayer","经济地理教授、研究组负责人","Professor, Head of Economic Geography","经济地理,区域经济发展","Economic geography,Regional economic development","人文地理","https://www.geography.unibe.ch/research/economic_geography/group_portrait/index_eng.html"],
 ["lu","Agnes Andersson","教授兼院长","Professor, Dean","农村生计,性别与发展,全球南方","Rural livelihoods,Gender and development,Global South","人文地理","https://portal.research.lu.se/en/persons/agnes-andersson/"],
 ["lu","Mads Barbesgaard","高级讲师（Docent）","Senior lecturer, docent","资源开采,农业变迁,政治经济学","Extractive industries,Agrarian transformation,Political economy","人文地理","https://portal.research.lu.se/en/persons/mads-barbesgaard/"],
 ["lu","Martina Angela Caretta","高级讲师（Docent）","Senior lecturer, docent","女性主义地理,采掘经济,气候适应","Feminist geographies,Extraction,Climate adaptation","人文地理","https://portal.research.lu.se/en/persons/martina-angela-caretta/"],
 ["lu","Lars Coenen","教授","Professor","创新地理,区域发展,可持续转型","Innovation geography,Regional change,Sustainability transitions","人文地理","https://portal.research.lu.se/en/persons/lars-coenen/"],
 ["lu","Muriel Côte","高级讲师（Docent）","Senior lecturer, docent","政治生态学,资源地理,矿产治理","Political ecology,Geographies of resources,Mineral policy","人文地理","https://portal.research.lu.se/en/persons/muriel-c%C3%B4te/"],
 ["lu","Kristoffer Ekberg","副高级讲师","Associate senior lecturer","人类生态学,环境史,气候行动阻力","Human ecology,Environmental history,Climate policy obstruction","人文地理","https://portal.research.lu.se/en/persons/kristoffer-ekberg/"],
 ["lu","Katherine Gough","教授","Professor","城市聚落,居住与工作,极端天气","Urban settlements,Home and work,Weather extremes","人文地理","https://portal.research.lu.se/en/persons/katherine-gough/"],
 ["lu","Markus Grillitsch","教授","Professor","经济地理,创新研究,区域发展","Economic geography,Innovation studies,Regional change","人文地理","https://portal.research.lu.se/en/persons/markus-grillitsch/"],
 ["lu","Nicklas Guldåker","高级讲师（休假中）","Senior lecturer, docent (on leave)","空间分析,脆弱性与韧性,危机管理","Spatial analysis,Vulnerability and resilience,Crisis management","地理信息科学","https://portal.research.lu.se/en/persons/nicklas-guld%C3%A5ker/"],
 ["lu","Henrik Gutzon Larsen","高级讲师（Docent）","Senior lecturer, docent","住房地理,地理思想,政治地理","Geographies of housing,Geographical thought,Political geography","人文地理","https://portal.research.lu.se/en/persons/henrik-gutzon-larsen/"],
 ["lu","Ola Hall","高级讲师兼系主任","Senior lecturer, docent, Head of department","地理信息系统,遥感,贫困研究","GIS,Earth observation,Poverty","地理信息科学","https://portal.research.lu.se/en/persons/ola-hall/"],
 ["lu","Ye Hong","副高级讲师","Associate senior lecturer","地理人工智能,人口流动,时空可达性","GeoAI,Human mobility,Time geography and accessibility","地理信息科学","https://portal.research.lu.se/en/persons/ye-hong/"],
 ["lu","Anders Lund Hansen","高级讲师（Docent）","Senior lecturer, docent","城市地理,政治生态学,视觉方法","Urban geography,Political ecology,Visual methods","人文地理","https://portal.research.lu.se/en/persons/anders-lund-hansen/"],
 ["lu","Yahia Mahmoud","高级讲师（Docent）","Senior lecturer, docent","发展研究,能源转型,全球南方创新","Development studies,Energy transitions,Innovation in the Global South","人文地理","https://portal.research.lu.se/en/persons/yahia-mahmoud/"],
 ["lu","Andreas Malm","高级讲师（Docent）","Senior lecturer, docent","气候政治,环境史,人类生态学","Climate politics,Environmental history,Human ecology","人文地理","https://portal.research.lu.se/en/persons/andreas-malm/"],
 ["lu","Thomas Malm","教授","Professor","人类生态学,大洋洲,岛屿研究","Human ecology,Oceania,Island geographies","人文地理","https://portal.research.lu.se/en/persons/thomas-malm/"],
 ["lu","Mikhail Martynovich","高级讲师（Docent）","Senior lecturer, docent","区域发展,劳动力市场,创新地理","Regional economies,Labour markets,Innovation geography","人文地理","https://portal.research.lu.se/en/persons/mikhail-martynovich/"],
 ["lu","Lorena Melgaço","副高级讲师","Associate senior lecturer","城市规划,地下空间,数字技术与空间生产","City planning,Subterranean spaces,Digital technologies and spatial production","人文地理","https://portal.research.lu.se/en/persons/lorena-melga%C3%A7o/"],
 ["lu","Johan Miörner","高级讲师（Docent）","Senior lecturer, docent","经济地理,可持续转型,基础设施创新","Economic geography,Sustainability transitions,New infrastructure","人文地理","https://portal.research.lu.se/en/persons/johan-mi%C3%B6rner/"],
 ["lu","Johan Pries","高级讲师（Docent）","Senior lecturer, docent","空间规划,社会运动,历史地理","Spatial planning,Social movements,Historical geography","人文地理","https://portal.research.lu.se/en/persons/johan-pries/"],
 ["lu","Vasna Ramasar","高级讲师（Docent）","Senior lecturer, docent","人类生态学,正义与女性主义,政治生态学","Human ecology,Justice and feminism,Political ecology","人文地理","https://portal.research.lu.se/en/persons/vasna-ramasar/"],
 ["lu","Josephine Rekers","高级讲师（Docent）","Senior lecturer, docent","经济地理,区域发展","Economic geography,Regional change","人文地理","https://portal.research.lu.se/en/persons/josephine-rekers/"],
 ["lu","Glyn Williams","教授","Professor","参与式发展,日常治理,城市地理","Participatory development,Everyday governance,Urban geography","人文地理","https://portal.research.lu.se/en/persons/glyn-williams/"]
];

const candidates='https://aissr.uva.nl/research/programme-groups-overview/governance-and-inclusive-development/staff/phd-candidates';
const manchester='https://www.humanities.manchester.ac.uk/geography/about/people/';
const patches=new Map([
 ['person-manchester-nerea-okongo',['Lecturer in Human Geography','人文地理讲师',manchester,'地理学科','Geography']],
 ...['jolanda-robinson','endratno-budi-santosa','felix-van-hoften','armstrong-mudzengerere'].map(slug=>[
  'person-uva-'+slug,['PhD candidate','博士候选人（院系列名）',candidates,'治理与包容性发展研究组','Governance and Inclusive Development']
 ]),
 ['person-uva-marleen-spieker',[null,null,candidates.replace('/phd-candidates',''),'治理与包容性发展研究组','Governance and Inclusive Development']]
]);
const sources=(url,roster)=>[...new Set([url,roster].filter(Boolean))].map(u=>({
 label:u===roster?'院系名录':'学校官方来源',url:u,observedAt:checked
}));
export function extendPeople(people){
 const merge=people.map(p=>{
  const patch=patches.get(p.id);
  if(!patch||p.position||p.role||p.roleDate>=checked||p.verifiedAt>checked)return p;
  const [position,positionZh,roleSource,unitZh,unitEn]=patch;
  return {...p,position,positionZh,roleSource,unitZh,unitEn,roleDate:checked,
   evidence:[...p.evidence||[],...sources(null,roleSource)]};
 });
 const key=p=>p.name.normalize('NFC').toLowerCase()+'|'+(p.institutionEn||p.institution);
 const existing=new Set(merge.map(key));
 for(const [code,name,positionZh,position,topics,topicsEn,discipline,officialUrl] of additions){
  const [institutionZh,institution,country,countryEn,unitZh,unitEn,roster]=schools[code];
  if(existing.has(key({name,institution})))continue;
  const slug=name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-');
  merge.push({id:'person-'+code+'-'+slug,name,institution,institutionZh,institutionEn:institution,country,countryEn,
   position,positionZh,topics:topics.split(','),topicsEn:topicsEn.split(','),discipline,unitZh,unitEn,
   officialUrl,verifiedAt:checked,roleDate:checked,roleSource:roster||officialUrl,
   identityStatus:'official_confirmed',evidence:sources(officialUrl,roster)});
 }
 return merge;
}
