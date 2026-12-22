// Convert complete V2Ray GeoSite / GeoIP groups. Node.js 22+, sing-box 1.14+.
const fs=require('node:fs'), path=require('node:path'),crypto=require('node:crypto');
const {execFile,execFileSync}=require('node:child_process');
const run=require('node:util').promisify(execFile);
const [dat,bin='sing-box',out='build']=process.argv.slice(2);
if(!dat)throw Error('node convert.cjs <dat directory> [sing-box path] [output directory]');
const info={compiler:execFileSync(bin,['version'],{encoding:'utf8'}).split(/\r?\n/)[0],source_version:5,inputs:{},groups:[]};
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function fields(b){
 let i=0;const list=[];
 function number(){let n=0,s=0;for(;;){if(i>=b.length||s>49)throw Error('Invalid varint');const v=b[i++];n+=(v&127)*2**s;if(!(v&128))return n;s+=7;}}
 while(i<b.length){const key=number(),id=key>>3,wire=key&7;
 if(wire===0)list.push([id,number()]);
 else if(wire===2){const len=number();if(i+len>b.length)throw Error('Invalid length');list.push([id,b.subarray(i,i+len)]);i+=len;}
 else throw Error('Unknown wire '+wire);}
 return list;
}
const field=(a,id)=>a.find(x=>x[0]===id)?.[1];
function cidr(a){
 const b=field(a,1),prefix=field(a,2)??0;
 if(![4,16].includes(b.length)||prefix>b.length*8)throw Error('Invalid CIDR');
 return (b.length===4?[...b].join('.'):Array.from({length:8},(_,i)=>b.readUInt16BE(i*2).toString(16)).join(':'))+'/'+prefix;
}
const names=new Set();
for(const dir of ['source','srs'])fs.mkdirSync(path.join(out,dir),{recursive:true});
for(const kind of ['geosite','geoip']){
 const data=fs.readFileSync(path.join(dat,kind+'.dat')),groups=fields(data);
 info.inputs[kind]={sha256:hash(data),groups:groups.length};
 for(const [tag,buf] of groups){
  if(tag!==1)throw Error('Unexpected root tag');
  const g=fields(buf),name=kind+'-'+field(g,1).toString().toLowerCase();
  if(!/^[a-z0-9_.!@-]+$/.test(name)||names.has(name))throw Error('Invalid group '+name);
  names.add(name);
  const rules={},counts={};
  for(const [id,entry] of g){
   if(id===1)continue;
   if(id!==2)throw Error('Unsupported group flag '+name);
   const a=fields(entry);
   const key=kind==='geoip'?'ip_cidr':['domain_keyword','domain_regex','domain_suffix','domain'][field(a,1)??0];
   const value=kind==='geoip'?cidr(a):field(a,2).toString();
   if(!key||!value)throw Error('Invalid '+name);
   (rules[key]??=[]).push(value);
  }
  for(const [k,v]of Object.entries(rules))counts[k]=v.length;
  if(!Object.keys(counts).length)throw Error('Empty '+name);
  const src=JSON.stringify({version:5,rules:[rules]})+'\n';
  fs.writeFileSync(path.join(out,'source',name+'.json'),src);
  info.groups.push({name,counts,json_sha256:hash(src)});
 }
}
console.log(info.inputs);
const queue=info.groups.slice().sort((a,b)=>Object.values(b.counts).reduce((s,n)=>s+n,0)-Object.values(a.counts).reduce((s,n)=>s+n,0));
let done=0;
async function worker(){
 while(queue.length){
 const row=queue.shift(),dest=path.join(out,'srs',row.name+'.srs');
 await run(bin,['rule-set','compile','-o',dest,path.join(out,'source',row.name+'.json')],{windowsHide:true});
 const b=fs.readFileSync(dest);
 if(b.toString('ascii',0,3)!=='SRS'||b.length<6)throw Error(row.name);
 row.bytes=b.length;row.srs_sha256=hash(b);
 if(++done%300===0)console.log(done);
 }
}
Promise.all(Array.from({length:4},worker)).then(()=>{
 info.groups.sort((a,b)=>a.name.localeCompare(b.name,'en'));
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(info,null,2)+'\n');
 console.log('Compiled',done);
}).catch(e=>{console.error(e.message);process.exit(1);});
