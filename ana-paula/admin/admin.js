import {confirmationsWorkbook} from "./export-confirmations.js";
const $=id=>document.getElementById(id);
const base="/ana-paula/api/admin/";
let rows=[],invites=[];
const fmt=new Intl.DateTimeFormat("es-MX",{dateStyle:"short",timeStyle:"short",timeZone:"America/Hermosillo"});
async function api(path,options={}){
 const response=await fetch(base+path,{cache:"no-store",credentials:"same-origin",...options});
 let result;try{result=await response.json()}catch{throw new Error("No se encontraron las funciones de Cloudflare Pages. Revisa la guía de instalación.")}
 if(!response.ok)throw Object.assign(new Error(result.error||"No fue posible completar la solicitud."),{status:response.status});
 return result;
}
function showLogin(message=""){
 rows=[];invites=[];$("rows").replaceChildren();$("links").replaceChildren();
 for(const id of ["families","total","reserved","declined"])$(id).textContent="0";
 $("dashboard").hidden=true;$("login").hidden=false;$("loginButton").disabled=false;$("loginStatus").textContent=message;
}
function error(message=""){$("adminError").hidden=!message;$("adminError").textContent=message}
function filtered(){const q=$("query").value.trim().toLocaleLowerCase("es-MX"),f=$("filter").value;return rows.filter(r=>r.family.toLocaleLowerCase("es-MX").includes(q)&&(f==="all"||(f==="yes"?r.attendees>0:r.attendees===0)))}
function renderRows(){
 const subset=filtered(),fragment=document.createDocumentFragment();
 for(const r of subset){
  const tr=document.createElement("tr");
  for(const value of [r.family,r.reserved,r.attendees]){const td=document.createElement("td");td.textContent=value;tr.append(td)}
  const attendance=document.createElement("td"),badge=document.createElement("span");badge.className=r.attendees?"yes":"no";badge.textContent=r.attendees?"Sí":"No";attendance.append(badge);tr.append(attendance);
  const date=document.createElement("td"),d=new Date(r.created_at);date.textContent=Number.isFinite(d.getTime())?fmt.format(d):"";tr.append(date);fragment.append(tr)
 }
 $("rows").replaceChildren(fragment);$("empty").hidden=subset.length>0;$("empty").textContent=rows.length?"No hay resultados para esta búsqueda.":"Todavía no hay confirmaciones.";
}
function render(){
 $("families").textContent=rows.length;$("total").textContent=rows.reduce((s,r)=>s+r.attendees,0);$("reserved").textContent=rows.reduce((s,r)=>s+r.reserved,0);$("declined").textContent=rows.filter(r=>r.attendees===0).length;
 $("links").replaceChildren();
 for(const i of invites){
  const div=document.createElement("div"),name=document.createElement("strong"),link=document.createElement("a"),button=document.createElement("button");
  div.className="link-row";name.textContent=i.reserved+" "+(i.reserved===1?"pase":"pases");
  link.href=i.url;link.target="_blank";link.rel="noreferrer noopener";link.textContent="Abrir";button.textContent="Copiar enlace";
  button.addEventListener("click",async()=>{const url=new URL(i.url,location.origin).href;try{await navigator.clipboard.writeText(url);for(const b of $("links").querySelectorAll("button"))b.textContent="Copiar enlace";button.textContent="Copiado"}catch{window.prompt("Copia este enlace:",url)}});
  div.append(name,link,button);$("links").append(div);
 }
 renderRows();
}
async function load(){
 $("refresh").disabled=true;error();
 try{const data=await api("confirmaciones");rows=data.rows;invites=data.invites;render();$("login").hidden=true;$("dashboard").hidden=false}
 catch(e){if(e.status===401||$("dashboard").hidden)showLogin(e.message);else error(e.message)}
 finally{$("refresh").disabled=false}
}
$("loginForm").addEventListener("submit",async e=>{
 e.preventDefault();$("loginButton").disabled=true;$("loginStatus").textContent="Ingresando…";
 try{await api("session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:$("password").value})});$("password").value="";await load()}
 catch(e){showLogin(e.message);$("password").value="";$("password").focus()}
});
$("refresh").addEventListener("click",load);
$("logout").addEventListener("click",async()=>{try{await api("session",{method:"DELETE"});showLogin()}catch(e){error(e.message)}});
$("query").addEventListener("input",renderRows);$("filter").addEventListener("change",renderRows);
$("export").addEventListener("click",()=>{const file=confirmationsWorkbook(filtered()),url=URL.createObjectURL(new Blob([file],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})),a=document.createElement("a");a.href=url;a.download="confirmaciones-ana-paula.xlsx";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)});
try{const data=await api("session");if(data.authenticated)await load();else showLogin()}catch(e){showLogin(e.message)}
