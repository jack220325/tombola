const NAMES=["vitto star","vitto mie","serena mai","serena muro","rosy","ally","giordy","patty","rebby","giovy","luigi","antonio","domenico","puzio","viola","gemmy","lilly","pietro"];
const S={
 s1:["pan gocciole","caramelle imbustate singolarmente","chupa chups","kinder cards","kinder bueno","cioccolatini","buste patatine piccole","altre merendine","altro"],
 s2:["coca cola","coca cola zero","tè pesca","tè limone","fanta","biscotti","patatine busta grande","nutella","pandoro","pancarrè","dolci fatti in casa","altro"],
 s3:["tombola","forchette","coltelli","bicchieri","tovaglioli"]};
const NOTE={s1:["altre merendine","altro"],s2:["altro"]};
const NOTEBOX={s1:"n1",s2:"n2"};
const MAX=4;
const LIM=(k,it)=>k==="s3"?4:(["altre merendine","altro","dolci fatti in casa"].includes(it)?Infinity:(it==="pandoro"?2:1));
let counts={s1:{},s2:{},s3:{}};let prefill={};
async function loadTaken(){
  try{const r=await fetch("/api/taken"+(sel.name?"?name="+encodeURIComponent(sel.name):""),{cache:"no-store"});
  const d=await r.json();counts=d.counts;return d.mine}catch{return null}
}
const sel={name:null,s1:new Set(),s2:new Set(),s3:new Set()};
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

function chip(label,on,cb){const b=document.createElement("button");b.type="button";b.className="chip"+(on?" on":"");b.textContent=label;b.onclick=cb;return b}

function renderNames(){
  const box=$("names");box.innerHTML="";
  NAMES.forEach(n=>box.appendChild(chip(n,sel.name===n,async()=>{
    sel.name=n;const mine=await loadTaken();
    ["s1","s2","s3"].forEach(k=>sel[k]=new Set(mine?mine[k]:[]));
    prefill=mine?mine.notes||{}:{};
    $("n1").innerHTML="";$("n2").innerHTML="";renderAll();
  })));
}
function renderSection(k){
  const box=$(k);box.innerHTML="";
  const full=sel[k].size>=MAX;
  S[k].forEach(it=>{
    const on=sel[k].has(it);
    const lim=LIM(k,it),used=(counts[k]||{})[it]||0;
    const gone=used>=lim&&!on;
    let label=it;
    if(gone)label=it+" · già preso";
    else if(lim!==Infinity)label=it+" · "+(lim-used)+" post"+(lim-used===1?"o":"i")+" rimast"+(lim-used===1?"o":"i");
    const c=chip(label,on,()=>{on?sel[k].delete(it):sel[k].add(it);renderSection(k)});
    if((full&&!on)||gone){c.disabled=true;if(gone)c.style.textDecoration="line-through"}
    box.appendChild(c);
  });
  if(NOTEBOX[k]){
    const nb=$(NOTEBOX[k]);
    const old={};nb.querySelectorAll("input").forEach(i=>old[i.dataset.k]=i.value);
    nb.innerHTML="";
    NOTE[k].filter(it=>sel[k].has(it)).forEach(it=>{
      const i=document.createElement("input");i.type="text";i.maxLength=200;
      i.dataset.k=k+":"+it;i.value=old[k+":"+it]||prefill[k+":"+it]||"";
      i.placeholder=it==="altro"?"Specifica cosa porti (altro)":"Specifica quali merendine porti";
      nb.appendChild(i);
    });
  }
}
function renderAll(){renderNames();["s1","s2","s3"].forEach(renderSection)}
loadTaken().then(renderAll);
renderAll();

$("send").onclick=async()=>{
  const err=$("err");err.textContent="";
  if(!sel.name)return err.textContent="Scegli prima il tuo nome.";
  const names={s1:"cose per la tombola",s2:"cose da mangiare",s3:"utensili"};
  for(const k of ["s1","s2","s3"])if(sel[k].size<1)return err.textContent=`Scegli almeno 1 opzione in "${names[k]}".`;
  const notes={};
  for(const i of document.querySelectorAll("#n1 input,#n2 input")){
    if(!i.value.trim()){i.focus();return err.textContent="Specifica cosa porti nei campi evidenziati."}
    notes[i.dataset.k]=i.value.trim();
  }
  $("send").disabled=true;
  try{
    const r=await fetch("/api/submit",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({name:sel.name,s1:[...sel.s1],s2:[...sel.s2],s3:[...sel.s3],notes})});
    const d=await r.json();
    if(!r.ok){
      if(r.status===409){await loadTaken();
        ["s1","s2","s3"].forEach(k=>[...sel[k]].forEach(it=>{if(((counts[k]||{})[it]||0)>=LIM(k,it))sel[k].delete(it)}));
        renderAll();}
      throw new Error(d.error||"Errore");
    }
    $("doneName").textContent=sel.name;
    $("formView").classList.add("hidden");$("doneView").classList.remove("hidden");
  }catch(e){err.textContent=e.message||"Errore di connessione, riprova."}
  $("send").disabled=false;
};
$("again").onclick=()=>{$("doneView").classList.add("hidden");$("formView").classList.remove("hidden")};
