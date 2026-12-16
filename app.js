const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const store=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('oc_'+k));localStorage.setItem('oc_'+k,JSON.stringify(v))}catch{return null}};
const toast=m=>{$('#toast').textContent=m;setTimeout(()=>$('#toast').textContent='',3000)};
const PARTS={cpu:'CPU',gpu:'GPU',board:'Motherboard',ram:'Memory',cooler:'Cooler',psu:'Power supply',case:'Case'};
let build=store('draft')||{},user=store('session'),timer,log='Type help to list commands.\n';
const part=k=>DB[k].find(p=>p.name===build[k]);
const find=(k,q)=>DB[k].find(p=>p.name.toLowerCase()===q.toLowerCase())||DB[k].find(p=>p.name.toLowerCase().includes(q.toLowerCase()));
const total=()=>Object.keys(PARTS).reduce((n,k)=>n+(part(k)?.price||0),0);
const draw=()=>Math.round((part('cpu')?.tdp||0)+(part('gpu')?.tdp||0)+80);
function check(){
 const [c,g,b,r,f,p,s]=Object.keys(PARTS).map(part),out=[];
 const test=(a,ok,y,n)=>a&&out.push([ok(),ok()?y:n]);
 test(c&&b,()=>c.socket===b.socket,'CPU fits the motherboard socket',`CPU needs ${c?.socket}, board is ${b?.socket}`);
 test(r&&b,()=>r.type===b.ram,'Memory type matches the board',`Board needs ${b?.ram} memory`);
 test(c&&f,()=>f.rating>=c.tdp,'Cooler can handle the CPU',`Cooler rated ${f?.rating}W, CPU can draw ${c?.tdp}W`);
 test(p&&(c||g),()=>p.watts>=draw()*1.3,'Power supply has 30% headroom',`Use at least ${Math.ceil(draw()*1.3)}W`);
 test(g&&s,()=>g.length<=s.maxgpu,'Graphics card fits the case',`Card is about ${g?.length}mm, case allows ${s?.maxgpu}mm`);
 test(b&&s,()=>s.fits==='ATX'||b.form==='mATX','Board fits the case','An ATX board will not fit this case');
 return out;
}
const verdict=()=>{const r=check(),n=Object.keys(PARTS).filter(k=>!part(k)).length;return r.map(([o,m])=>`<p class="${o?'ok':'bad'}">${o?'PASS':'FAIL'}: ${m}</p>`).join('')+(n?`<p>${n} part(s) still to pick.</p>`:'')||'<p>Pick parts to run checks.</p>'};
const table=(list,cols)=>`<div class="scroll"><table><tr>${cols.map(c=>`<th>${c}</th>`).join('')}</tr>${list.map(p=>`<tr>${cols.map(c=>`<td>${p[c]}</td>`).join('')}</tr>`).join('')}</table></div>`;
const opts=(k,sel)=>DB[k].map(p=>`<option ${p.name===sel?'selected':''}>${p.name}</option>`).join('');

async function hash(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const saves=()=>store('builds_'+user)||[];
function save(name){if(!user)return 'Log in on the Account page first.';if(!name)return 'Give the build a name.';if(!Object.keys(build).length)return 'Pick at least one part first.';store('builds_'+user,[...saves().filter(b=>b.name!==name),{name,parts:{...build}}]);return 'Saved '+name}
function load(name){const b=saves().find(b=>b.name===name);if(!b)return 'No saved build named '+name;build={...b.parts};store('draft',build);return 'Loaded '+name}

function specs(){
 let gpu='Hidden by browser';try{const gl=document.createElement('canvas').getContext('webgl'),x=gl.getExtension('WEBGL_debug_renderer_info');gpu=gl.getParameter(x?x.UNMASKED_RENDERER_WEBGL:gl.RENDERER)}catch{}
 const n=navigator;return{'Graphics':gpu,'Logical CPU threads':n.hardwareConcurrency||'Unavailable','Approx. memory':n.deviceMemory?n.deviceMemory+' GB (browser caps this)':'Unavailable','Platform':n.userAgentData?.platform||n.platform,'Screen':`${Math.round(screen.width*devicePixelRatio)} × ${Math.round(screen.height*devicePixelRatio)}`,'Browser':n.userAgent}}
let fps=0,frames=0,last=performance.now(),lag=0,battery;
(function tick(t){frames++;if(t-last>=1000){fps=Math.round(frames*1000/(t-last));frames=0;last=t}requestAnimationFrame(tick)})(last);
navigator.getBattery?.().then(b=>battery=b);
function status(){const t=performance.now();return{'Network':navigator.onLine?'Online':'Offline','Frame rate':fps+' FPS','Main thread delay':lag.toFixed(1)+' ms','JS heap':performance.memory?(performance.memory.usedJSHeapSize/1048576).toFixed(1)+' MB':'Unavailable','Battery':battery?`${Math.round(battery.level*100)}%${battery.charging?' charging':''}`:'Unavailable','Session uptime':Math.floor(t/1000)+' s'}}
const kv=o=>Object.entries(o).map(([k,v])=>`<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join('');
function bench(){let x=0,n=0,end=performance.now()+1000;while(performance.now()<end){for(let i=0;i<1e5;i++)x+=Math.sqrt(i);n++}return n}

const HELP=`help, specs, status, clear
list cpu|gpu          info <part>
compare <a> vs <b>    rank gaming|multi|single|raster|rt
add cpu|gpu|board|ram|cooler|psu|case <name>
build, check, save <name>, load <name>, builds, whoami
goto <page>`;
function run(line){
 const [cmd,...a]=line.trim().split(/\s+/),q=a.join(' '),any=s=>s&&(find('cpu',s)||find('gpu',s));
 const show=o=>o?Object.entries(o).map(e=>e.join(': ')).join('\n'):'Part not found.';
 switch(cmd.toLowerCase()){
 case'help':return HELP;case'specs':return show(specs());case'status':return show(status());
 case'list':return DB[q]?DB[q].map(p=>p.name).join('\n'):'Usage: list cpu';
 case'info':return show(any(q));
 case'compare':{const [x,y]=q.split(/ vs /i).map(any);return x&&y?Object.keys(x).map(k=>`${k}: ${x[k]} | ${y[k]??'-'}`).join('\n'):'Usage: compare 9800X3D vs 14900K'}
 case'rank':{const k=['raster','rt'].includes(q)?'gpu':'cpu';return DB[k][0][q]!=null?[...DB[k]].sort((x,y)=>y[q]-x[q]).map((p,i)=>`${i+1}. ${p.name}  ${p[q]}`).join('\n'):'Usage: rank gaming'}
 case'add':{const k=a[0],p=DB[k]&&a[1]&&find(k,a.slice(1).join(' '));if(!p)return'Usage: add gpu 5080';build[k]=p.name;store('draft',build);return'Added '+p.name}
 case'build':return Object.keys(PARTS).map(k=>`${PARTS[k]}: ${build[k]||'-'}`).join('\n')+`\nTotal: $${total()}`;
 case'check':return check().map(([o,m])=>(o?'PASS ':'FAIL ')+m).join('\n')||'Add at least two related parts.';
 case'save':return save(q);case'load':return load(q);
 case'builds':return saves().map(b=>b.name).join('\n')||'No saved builds.';
 case'whoami':return user||'guest';
 case'goto':if(PAGES[q]){location.hash=q;return'Opening '+q}return'Pages: '+Object.keys(PAGES).join(', ');
 default:return'Unknown command. Type help.'}}

const PAGES={
home(el){el.innerHTML=`<h1>OVERCLOCK</h1><p>Look up parts, compare them, and check a build before you buy it.</p><div id="term"><div id="out"></div><input id="cmd" aria-label="Terminal command" placeholder="> help" autocomplete="off"></div>`;
 const o=$('#out'),i=$('#cmd'),hist=[];let n=0;o.textContent=log;o.scrollTop=1e6;
 i.onkeydown=e=>{if(e.key==='Enter'&&i.value.trim()){const v=i.value;i.value='';hist.push(v);n=hist.length;log=v.trim()==='clear'?'':log+`> ${v}\n${run(v)}\n`;o.textContent=log;o.scrollTop=1e6}
 else if(e.key==='ArrowUp'&&n){e.preventDefault();i.value=hist[--n]}else if(e.key==='ArrowDown'){i.value=hist[n=Math.min(n+1,hist.length)]||''}}},
database(el){el.innerHTML=`<h2>Parts database</h2><div class="row"><select id="k"><option value="cpu">CPUs</option><option value="gpu">GPUs</option></select><input id="s" placeholder="Search by name" aria-label="Search"></div><div id="res"></div><p>Prices and specs are approximate. TDP is the higher turbo limit for some Intel chips.</p>`;
 const f=()=>{const k=$('#k').value,l=DB[k].filter(p=>p.name.toLowerCase().includes($('#s').value.toLowerCase()));$('#res').innerHTML=l.length?table(l,Object.keys(DB[k][0]).filter(c=>!['single','multi','gaming','raster','rt'].includes(c))):'No match. Try a shorter name.'};$('#k').onchange=$('#s').oninput=f;f()},
compare(el){el.innerHTML=`<h2>Compare</h2><div class="row"><select id="k"><option value="cpu">CPUs</option><option value="gpu">GPUs</option></select><select id="a" aria-label="First part"></select><select id="b" aria-label="Second part"></select></div><div id="res"></div>`;
 const f=()=>{const k=$('#k').value,x=find(k,$('#a').value),y=find(k,$('#b').value),low=['tdp','price'];$('#res').innerHTML=`<div class="scroll"><table><tr><th></th><th>${x.name}</th><th>${y.name}</th></tr>${Object.keys(x).slice(1).map(c=>{const w=(p,q)=>typeof p[c]==='number'&&p[c]!==q[c]&&(p[c]>q[c])!==low.includes(c)?'win':'';return`<tr><th>${c}</th><td class="${w(x,y)}">${x[c]}</td><td class="${w(y,x)}">${y[c]}</td></tr>`}).join('')}</table></div>`};
 const fill=()=>{const k=$('#k').value;$('#a').innerHTML=opts(k);$('#b').innerHTML=opts(k,DB[k][1].name);f()};$('#k').onchange=fill;$('#a').onchange=$('#b').onchange=f;fill()},
build(el){el.innerHTML=`<h2>Build planner and compatibility check</h2><div class="grid"><div class="box">${Object.entries(PARTS).map(([k,v])=>`<label>${v}<select data-k="${k}"><option value="">Choose</option>${opts(k,build[k])}</select></label>`).join('')}</div><div class="box"><h3 id="sum"></h3><div id="res"></div><div class="row"><input id="n" placeholder="Build name" aria-label="Build name"><button id="sv">Save build</button><button id="cl">Clear parts</button></div></div></div>`;
 const f=()=>{$('#sum').textContent=`$${total()}, about ${draw()-80?draw():0}W under load`;$('#res').innerHTML=verdict()};
 el.querySelectorAll('[data-k]').forEach(s=>s.onchange=()=>{build[s.dataset.k]=s.value;store('draft',build);f()});$('#sv').onclick=()=>toast(save($('#n').value.trim()));$('#cl').onclick=()=>{build={};store('draft',build);route()};f()},
benchmarks(el){const M={gaming:['cpu','CPU gaming'],multi:['cpu','CPU multi-core'],single:['cpu','CPU single-core'],raster:['gpu','GPU raster'],rt:['gpu','GPU ray tracing']};
 el.innerHTML=`<h2>Performance rankings</h2><p>Estimated index, 100 = fastest listed.</p><div class="row"><select id="m" aria-label="Metric">${Object.entries(M).map(([k,v])=>`<option value="${k}">${v[1]}</option>`).join('')}</select><label><input type="checkbox" id="v" style="display:inline;width:auto"> Sort by value (points per $100)</label></div><div id="res"></div><div class="box"><h3>Test this device</h3><button id="run">Run 1-second CPU test</button> <span id="score"></span></div>`;
 const f=()=>{const m=$('#m').value,val=p=>$('#v').checked?+(p[m]/p.price*100).toFixed(1):p[m],l=[...DB[M[m][0]]].sort((a,b)=>val(b)-val(a)),max=val(l[0]);$('#res').innerHTML=l.map((p,i)=>`<p>${i+1}. ${p.name}: ${val(p)}</p><div class="bar" style="width:${val(p)/max*100}%"></div>`).join('')};$('#m').onchange=$('#v').onchange=f;f();
 $('#run').onclick=()=>{$('#score').textContent='Running…';setTimeout(()=>{const s=bench(),best=Math.max(s,store('best')||0);store('best',best);$('#score').textContent=`Score ${s}, best ${best}. Single-thread browser test, comparable only in the same browser.`},50)}},
system(el){el.innerHTML=`<h2>Your system</h2><div class="grid"><div class="box"><h3>Specs</h3><table>${kv(specs())}</table></div><div class="box"><h3>Live status</h3><table id="live"></table></div></div><p>Browsers cannot read temperatures, clock speeds or total CPU and GPU usage. Nothing here leaves your device.</p>`;
 const f=()=>$('#live').innerHTML=kv(status());f();let t=performance.now();timer=setInterval(()=>{const now=performance.now();lag=Math.max(0,now-t-1000);t=now;f()},1000)},
account(el){if(user){el.innerHTML=`<h2>${esc(user)}’s builds</h2><button id="lo">Log out</button><div class="grid" style="margin-top:14px">${saves().map((b,i)=>`<div class="box"><h3>${esc(b.name)}</h3><p>${Object.values(b.parts).filter(Boolean).map(esc).join('<br>')}</p><button data-l="${i}">Load</button> <button data-d="${i}">Delete</button></div>`).join('')||'<p>No saved builds yet. Save one from the Build page.</p>'}</div>`;
 $('#lo').onclick=()=>{user=null;store('session',null);route()};
 el.querySelectorAll('[data-l]').forEach(x=>x.onclick=()=>{load(saves()[x.dataset.l].name);location.hash='build'});
 el.querySelectorAll('[data-d]').forEach(x=>x.onclick=()=>{store('builds_'+user,saves().filter((_,i)=>i!=x.dataset.d));route()});return}
 el.innerHTML=`<h2>Account</h2><div class="box" style="max-width:380px"><label>Username<input id="u" autocomplete="username"></label><label>Password<input id="p" type="password" autocomplete="current-password"></label><div class="row"><button id="in">Log in</button><button id="up">Create account</button></div><p>Accounts are stored in this browser only and do not sync. Do not reuse a real password.</p></div>`;
 const auth=async isNew=>{const u=$('#u').value.trim().toLowerCase(),p=$('#p').value,all=store('users')||{};if(!u||p.length<6)return toast('Enter a username and 6+ character password.');
  const has=Object.hasOwn(all,u);if(isNew&&has)return toast('That username is taken.');const salt=has?all[u].salt:crypto.randomUUID(),h=await hash(salt+p);
  if(isNew){all[u]={salt,h};store('users',all)}else if(!has||all[u].h!==h)return toast('Wrong username or password.');user=u;store('session',u);route()};
 $('#in').onclick=()=>auth(false);$('#up').onclick=()=>auth(true)}};
function route(){clearInterval(timer);const p=Object.hasOwn(PAGES,location.hash.slice(1))?location.hash.slice(1):'home',el=$('#app');
 $('nav').innerHTML=Object.keys(PAGES).map(k=>`<a href="#${k}" class="${k===p?'on':''}">${k[0].toUpperCase()+k.slice(1)}</a>`).join('');
 el.style.animation='none';el.offsetWidth;el.style.animation='';PAGES[p](el)}
addEventListener('hashchange',route);route();
