/* ---- Area riservata: apri con #admin nell'indirizzo, oppure tocca 5 volte il titolo ---- */
function showAdmin(){$("formView").classList.add("hidden");$("doneView").classList.add("hidden");$("adminView").classList.remove("hidden")}
function showForm(){$("adminView").classList.add("hidden");$("formView").classList.remove("hidden");history.replaceState(null,"",location.pathname)}
let taps=0,tt;
$("title").onclick=()=>{taps++;clearTimeout(tt);tt=setTimeout(()=>taps=0,1500);if(taps>=5){taps=0;showAdmin()}};
if(location.hash==="#admin")showAdmin();
window.addEventListener("hashchange",()=>{if(location.hash==="#admin")showAdmin()});
$("back").onclick=showForm;
$("pwd").addEventListener("keydown",e=>{if(e.key==="Enter")$("login").click()});

$("login").onclick=async()=>{
  $("aerr").textContent="";
  try{
    const r=await fetch("/api/admin",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:$("pwd").value})});
    const d=await r.json();
    if(!r.ok)throw new Error(d.error||"Errore");
    renderResults(d.entries);
  }catch(e){$("aerr").textContent=e.message}
};

function renderResults(entries){
  entries.sort((a,b)=>a.name.localeCompare(b.name));
  const done=entries.map(e=>e.name);
  const missing=NAMES.filter(n=>!done.includes(n));
  const fmt=(e,k)=>e[k].map(it=>{
    const n=e.notes&&e.notes[k+":"+it];
    return `<span class="tag">${esc(it)}${n?": <b>"+esc(n)+"</b>":""}</span>`}).join("");
  const totals=k=>{
    const c={};entries.forEach(e=>e[k].forEach(it=>c[it]=(c[it]||0)+1));
    return Object.entries(c).sort((a,b)=>b[1]-a[1]).map(([it,n])=>`<div class="tot"><span>${esc(it)}</span><b>${n}</b></div>`).join("")||"<p class='hint'>Nessuno</p>";
  };
  const extras=k=>entries.flatMap(e=>Object.entries(e.notes||{}).filter(([key])=>key.startsWith(k+":")).map(([key,v])=>`<div class="tot"><span style="text-transform:capitalize">${esc(e.name)} · ${esc(key.split(":")[1])}</span><b>${esc(v)}</b></div>`)).join("");
  $("results").innerHTML=`
   <div class="card"><h2>Risposte: ${entries.length}/${NAMES.length}</h2>
     <p class="hint ${missing.length?"miss":""}">${missing.length?"Mancano: "+missing.map(esc).join(", "):"Hanno risposto tutti! 🎉"}</p></div>
   <div class="card"><h2>🎁 Totali tombola</h2>${totals("s1")}${extras("s1")}</div>
   <div class="card"><h2>🍕 Totali cibo e bevande</h2>${totals("s2")}${extras("s2")}</div>
   <div class="card"><h2>🍴 Totali utensili</h2>${totals("s3")}</div>
   <div class="card"><h2>Chi porta cosa</h2>
   ${entries.map(e=>`<div style="padding:10px 0;border-bottom:1px solid var(--line)"><div class="who">${esc(e.name)}</div>
     <div class="hint" style="margin:6px 0 0">Tombola</div>${fmt(e,"s1")}
     <div class="hint" style="margin:6px 0 0">Cibo</div>${fmt(e,"s2")}
     <div class="hint" style="margin:6px 0 0">Utensili</div>${fmt(e,"s3")}</div>`).join("")}</div>
   <button class="btn" id="refresh">Aggiorna</button>`;
  $("results").classList.remove("hidden");
  $("refresh").onclick=()=>$("login").click();
}
