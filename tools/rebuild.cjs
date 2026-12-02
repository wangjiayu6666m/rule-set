// 修改版规则数据与构建脚本：GPL-3.0；2026-12-02。源数据许可证见 ../LICENSE。
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const write=(p,j)=>{const dest=path.join(root,p);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,JSON.stringify(j,null,2)+'\n');};
const compiler=process.argv[2]||process.env.SING_BOX_BINARY||'sing-box';
const base=read('reference/base-cn.source.json').rules[0],p=read('reference/policy-inputs.json');
const uniq=arr=>[...new Set(arr)].sort();
function suffixMatch(host,suffix){return host===suffix||host.endsWith('.'+suffix);}
function normalize(input){
 const suffix=uniq(input.domain_suffix||[]);const sset=new Set(suffix);
 const pruned=suffix.filter(host=>{for(let i=host.indexOf('.');i!==-1;i=host.indexOf('.',i+1))if(sset.has(host.slice(i+1)))return false;return true;});
 const exact=uniq(input.domain||[]).filter(host=>{if(sset.has(host))return false;for(let i=host.indexOf('.');i!==-1;i=host.indexOf('.',i+1))if(sset.has(host.slice(i+1)))return false;return true;});
 const result={};if(exact.length)result.domain=exact;if(pruned.length)result.domain_suffix=pruned;if(input.domain_regex?.length)result.domain_regex=uniq(input.domain_regex);return result;
}
const merge=(...xs)=>Object.fromEntries(['domain','domain_suffix','domain_regex'].map(k=>[k,xs.flatMap(x=>x[k]||[])]));
const foreign=normalize(p.overseas_dedicated);
const positive=normalize(merge(base,p.shared,p.four_apps,foreign)),shared=normalize(p.shared);
const defs={
 'china-direct':{rules:[positive]},
 'shared-direct':{rules:[shared]},
 'overseas-direct':{rules:[foreign]}
};
const artifacts=[];
function run(args){const r=cp.spawnSync(compiler,args,{encoding:'utf8',windowsHide:true});if(r.error)throw r.error;if(r.status!==0)throw Error(args.join(' ')+'\n'+r.stdout+'\n'+r.stderr);return(r.stdout+r.stderr).trim();}
const version=run(['version']).split('\n')[0];
for(const format of [5])for(const [name,def]of Object.entries(defs)){
 const prefix='';const source=prefix+name+'.json',binary=prefix+name+'.srs';write(source,{version:format,...def});run(['rule-set','compile','--output',path.join(root,binary),path.join(root,source)]);const data=fs.readFileSync(path.join(root,binary));if(data.subarray(0,3).toString()!=='SRS'||(data[3]<1||data[3]>5))throw Error('Unexpected SRS header '+binary);
 artifacts.push({source,binary,source_version:format,binary_header_version:data[3],bytes:data.length,sha256:crypto.createHash('sha256').update(data).digest('hex')});
}
const counts=x=>Object.fromEntries(Object.entries(x).map(([k,v])=>[k,v.length]));
write('build.json',{compiler:version,policy:'China domains + all listed shared roots + listed Chinese companies overseas service domains direct',base_entries:counts(base),shared_roots:p.shared.domain_suffix.length,overseas_direct:counts(foreign),positive_after_deduplication:counts(positive),no_ip_cidr:true,no_process_rules:true,no_domain_keyword:true,artifacts});
const routeFor=prefix=>({route:{rule_set:[{type:'local',tag:'china-direct',format:'binary',path:prefix+'china-direct.srs'}],rules:[{rule_set:['china-direct'],action:'route',outbound:'direct'}]},dns:{rules:[{rule_set:['china-direct'],action:'route',server:'direct-dns-1'}]}});
write('integration-fragment.json',routeFor(''));
console.log(JSON.stringify({compiler:version,positive:counts(positive),shared_roots:p.shared.domain_suffix.length,overseas:counts(foreign),artifacts:artifacts.map(x=>({binary:x.binary,version:x.binary_header_version,bytes:x.bytes}))},null,2));
