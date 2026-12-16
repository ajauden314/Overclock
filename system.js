// Task Manager view. Full PC data needs agent.py running locally; otherwise browser data only.
const AGENT='http://127.0.0.1:8765';
const TM={tab:'Performance',sel:'CPU',sort:'cpu',q:'',live:false,d:null,h:{}};
const push=(k,v)=>{(TM.h[k]??=Array(60).fill(0)).push(v);TM.h[k].shift()};
function graph(k,max,cls='',col='#22e6ff'){const a=TM.h[k]||[0],m=max||Math.max(1,...a),pts=a.map((v,i)=>`${i*300/59},${100-Math.min(v/m,1)*96}`).join(' ');
 return `<svg class="${cls}" viewBox="0 0 300 100" preserveAspectRatio="none" role="img" aria-label="${k} history"><path d="M0 25H300M0 50H300M0 75H300M75 0V100M150 0V100M225 0V100" stroke="#16382c" fill="none"/><polygon points="0,100 ${pts} 300,100" fill="${col}" opacity=".2"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`}
const gb=b=>(b/1073741824).toFixed(1)+' GB',mb=b=>(b/1048576).toFixed(2)+' MB/s';
function metrics(){const d=TM.d;
 if(!d){const s=status();push('Frame rate',fps);push('Delay',lag);const m=performance.memory?.usedJSHeapSize/1048576||0;push('Page memory',m);
  return{'Frame rate':[fps+' FPS',0,s],'Delay':[lag.toFixed(1)+' ms',0,s],'Page memory':[m?m.toFixed(1)+' MB':'Unavailable',0,s]}}
 push('CPU',d.cpu);push('Memory',d.mem.percent);push('Disk',d.disk.rate);push('Network',d.net.rate);d.cores.forEach((v,i)=>push('Core '+i,v));
 const out={CPU:[d.cpu.toFixed(0)+'%',100,{'Speed':d.freq?d.freq+' MHz':'Unavailable','Logical processors':d.cores.length,'Physical cores':d.physical,'Processes':d.count,'Up time':(d.uptime/3600).toFixed(1)+' h'}],
  Memory:[d.mem.percent+'%',100,{'In use':gb(d.mem.used),'Available':gb(d.mem.available),'Total':gb(d.mem.total),'Swap used':gb(d.swap)}],
  Disk:[mb(d.disk.rate),0,{'Read':mb(d.disk.read),'Write':mb(d.disk.write),...d.disk.parts}],
  Network:[mb(d.net.rate),0,{'Send':mb(d.net.send),'Receive':mb(d.net.recv)}]};
 d.gpus.forEach((g,i)=>{const k='GPU '+i;push(k,g.load);out[k]=[g.load+'%',100,{'Name':g.name,'Memory':`${g.used} / ${g.total} MB`,'Temperature':g.temp+' °C'}]});return out}
function render(){const el=$('#tm');if(!el)return;const m=metrics(),d=TM.d,t=TM.tab;
 if(t==='Performance'){if(!m[TM.sel])TM.sel=Object.keys(m)[0];const [val,max,info]=m[TM.sel];
  el.innerHTML=`<div class="perf"><aside>${Object.entries(m).map(([k,v])=>`<button data-m="${k}" class="${k===TM.sel?'on':''}">${k}<br>${v[0]}${graph(k,v[1])}</button>`).join('')}</aside><div><h3>${TM.sel}: ${val}</h3>${graph(TM.sel,max,'big',TM.sel==='Memory'?'#39ff88':'#22e6ff')}<p>Last 60 seconds</p>${d&&TM.sel==='CPU'?`<div class="cores">${d.cores.map((v,i)=>`<div title="Core ${i}: ${v}%">${graph('Core '+i,100)}</div>`).join('')}</div>`:''}<table>${kv(info)}</table></div></div>`;return}
 if(t==='This browser'){el.innerHTML=`<table>${kv(specs())}${kv(status())}</table>`;return}
 if(!d){el.innerHTML='<p>Start agent.py and press Connect to see this tab. Browsers cannot read it on their own.</p>';return}
 let rows=d[{Processes:'procs',Details:'procs',Users:'users',Startup:'startup',Services:'services'}[t]]||[];
 if(t==='Processes')rows=rows.map(({name,pid,cpu,memory})=>({name,pid,cpu,memory}));
 rows=rows.filter(r=>Object.values(r).join(' ').toLowerCase().includes(TM.q)).sort((a,b)=>typeof a[TM.sort]==='number'?b[TM.sort]-a[TM.sort]:String(a[TM.sort]).localeCompare(b[TM.sort]));
 const cols=Object.keys(rows[0]||{}),top=el.querySelector('.list')?.scrollTop||0;
 el.innerHTML=rows.length?`<div class="scroll list"><table><tr>${cols.map(c=>`<th data-s="${c}">${c}${c==='cpu'?' %':c==='memory'?' MB':''}</th>`).join('')}</tr>${rows.slice(0,200).map(r=>`<tr>${cols.map(c=>`<td>${esc(r[c]??'-')}</td>`).join('')}</tr>`).join('')}</table></div>`:'<p>Nothing to show yet.</p>';
 if(rows.length)el.querySelector('.list').scrollTop=top}
PAGES.system=el=>{const tabs=['Performance','Processes','Details','Startup','Users','Services','This browser'];
 el.innerHTML=`<h2>Task manager</h2><div class="row"><button id="con"></button><span id="state" role="status"></span><input id="q" placeholder="Filter lists" aria-label="Filter lists"></div><div class="tm"><div class="tabs">${tabs.map(x=>`<button data-t="${x}">${x}</button>`).join('')}</div><div id="tm"></div></div><p>Without the helper, graphs cover this page only. <a href="agent.py" download style="color:var(--c)">Download agent.py</a></p>`;
 const label=()=>{$('#con').textContent=TM.live?'Disconnect':'Connect to my PC';$('#state').textContent=TM.d?'Showing your PC':'Showing browser data';el.querySelectorAll('[data-t]').forEach(b=>b.className=b.dataset.t===TM.tab?'on':'')};
 let busy=false,t=performance.now();
 const poll=async()=>{if(busy)return;busy=true;const now=performance.now();lag=Math.max(0,now-t-1000);t=now;
  if(TM.live)try{const r=await fetch(`${AGENT}/stats?tab=${TM.tab}`,{signal:AbortSignal.timeout(5000)});if(!r.ok)throw 0;const d=await r.json();if(TM.live)TM.d=d}catch{TM.live=false;TM.d=null;toast('No reply from agent.py. Check it is running and allows this site.')}
  busy=false;if($('#tm')){label();render()}};
 $('#con').onclick=()=>{TM.live=!TM.live;TM.d=null;TM.h={};label();poll()};
 $('#q').oninput=e=>{TM.q=e.target.value.toLowerCase();render()};
 el.querySelector('.tm').onclick=e=>{const b=e.target.closest('[data-t],[data-m],[data-s]');if(!b)return;const{t:tab,m,s}=b.dataset;if(tab){TM.tab=tab;TM.sort=tab==='Processes'||tab==='Details'?'cpu':'name'}if(m)TM.sel=m;if(s)TM.sort=s;label();render()};
 label();render();timer=setInterval(poll,1000)};
if(location.hash==='#system')route();
