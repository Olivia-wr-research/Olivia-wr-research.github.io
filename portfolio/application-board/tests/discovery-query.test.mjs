import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {publicReleaseDataset} from '../dist/public-dataset.mjs';
import {joinNotices} from '../dist/reviewed-catalogue.mjs';
import {isPublicOpportunity,collapseProgrammeRows,fundingKinds} from '../dist/opportunity.mjs';
import {levelOf,regionOf,disciplineOf} from '../dist/geography-filters.mjs';
import {queryFor} from '../dist/search-query.mjs';
import {match,terms} from '../dist/matching.mjs';

const packet=JSON.parse(readFileSync(new URL('../dist/europe-reviewed.json',import.meta.url),'utf8'));
const day=packet.date;
const joined=joinNotices(publicReleaseDataset.records,packet,null,day);
const rows=collapseProgrammeRows(joined.filter(j=>isPublicOpportunity(j,day)).map(j=>({j}))).map(r=>r.j);
const ids=test=>rows.filter(test).map(j=>j.id);
const lookup=q=>ids(queryFor(q));
const row=id=>rows.find(j=>j.id===id);

test('Region, country and role words agree with structured filters in compact and mixed-language queries',()=>{
 const phd=j=>levelOf(j)==='phd',european=ids(j=>regionOf(j)==='europe'&&phd(j));
 assert.ok(european.length);
 for(const q of ['欧洲 博士','欧洲博士','Europe PhD','欧洲，博士','欧洲博士生'])assert.deepEqual(lookup(q),european,q);
 for(const q of ['荷兰 博士','荷兰博士','Netherlands PhD'])assert.deepEqual(lookup(q),ids(j=>j.country==='荷兰'&&phd(j)),q);
 for(const [label,level] of [['教职','faculty'],['博士后','postdoc'],['硕士','masters'],['博士','phd']]){
  assert.deepEqual(lookup(label),ids(j=>levelOf(j)===level));
 }
 assert.deepEqual(lookup('欧洲人文地理博士'),lookup('europe human geography phd'));
 assert.ok(lookup('欧洲人文地理博士').includes('geo-eu-261213-nl3'));
});

test('Salaried doctoral queries and overlapping funding filters keep the original evidence distinctions',()=>{
 const paid=ids(j=>levelOf(j)==='phd'&&fundingKinds(j).includes('employment'));
 assert.ok(paid.includes('geo-uis-311742'));
 for(const q of ['岗位制博士','受薪博士','salaried PhD','博士 岗位制'])assert.deepEqual(lookup(q),paid,q);
 const salaried=row('geo-uis-311742');
 assert.ok(!queryFor('全奖')(salaried));
 assert.ok(!queryFor('奖学金')(salaried));
 for(const q of ['奖学金','stipend','scholarship 津贴'])assert.ok(lookup(q).includes('geo-lse-cities-27'));
});

test('Geography aliases, accented text and original titles remain searchable',()=>{
 for(const [zh,en] of [['人文地理','human geography'],['地理信息系统','GIS'],['遥感','remote sensing'],['经济地理','economic geography']]){
  assert.deepEqual(lookup(zh),lookup(en));assert.ok(lookup(zh).length);
 }
 for(const j of rows)for(const name of [j.title,j.titleEn])if(name)assert.ok(queryFor(name)(j),name);
 assert.ok(queryFor('Munchen 城市')({city:'München',topics:['城市研究']}));
});

test('GIS with Chinese adjacency or named tools matches while synergistic and capacity do not',()=>{
 const air=row('geo-centa-b13-27');
 assert.equal(queryFor('GIS')(air),false);
 assert.equal(disciplineOf(air).includes('gis'),false);
 for(const tag of [' GIS ','QGIS','ArcGIS','GIScience','卫星GIS制图']){
  assert.ok(queryFor('地理信息系统')({topics:[tag]}),tag);
  assert.ok(disciplineOf({topics:[tag]}).includes('gis'),tag);
 }
 assert.equal(queryFor('城市')({title:'Capacity building'}),false);
});

test('A profile recognizes explicit method tags, two-character interests and deduplicated bilingual concepts',()=>{
 assert.deepEqual(terms('GIS、访谈，GIS'),['gis','访谈']);
 const utrecht=row('geo-eu-261213-nl3'),innovation=row('geo-uis-311742');
 const m=match(utrecht,{topics:'城市',methods:'GIS、访谈，interviews'},day);
 assert.deepEqual(m.components.map(c=>c.hits.length),[1,2]);
 assert.equal(match(utrecht,{topics:'urban',methods:'geographic information systems, interview'},day).score,100);
 assert.equal(match(innovation,{topics:'创新',methods:'文本分析'},day).score,100);
 assert.equal(match(innovation,{methods:'经济地理'},day).score,0);
 assert.equal(match({topics:['synergistic'],methods:[]},{methods:'GIS'},day).score,0);
 assert.equal(m.checks.find(x=>x.label==='学历要求').state,'unknown');
});
