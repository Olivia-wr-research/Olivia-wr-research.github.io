export function opportunityCategory(j){
 if(j.status==='programme'||j.type==='phd-programme')return 'programme';
 if(j.category==='intake'||j.type==='phd-intake')return 'intake';
 if(j.status==='resource'||j.type==='learning')return 'learning';
 if(/^(phd|master|studentship|doctoral)/i.test(j.type||'PhD'))return 'study';
 return 'work';
}
