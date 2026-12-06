import {initializeApp} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {getAuth,signInWithEmailAndPassword,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {getDatabase,ref,onValue,set,push,update,remove} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js";

const app=initializeApp({

apiKey:"AIzaSyDJ2er-0AiZ12041dS7TTvYyOAYcxsgSQo",

authDomain:"yggdrasil-4b875.firebaseapp.com",

databaseURL:"https://yggdrasil-4b875-default-rtdb.asia-southeast1.firebasedatabase.app",

projectId:"yggdrasil-4b875",

appId:"1:1028781655499:web:2a0e35403252105a94224e"

});
const masterUID="36STw5z7w5Wmt05vIfagjUZpZxr1";
const db=getDatabase(app),auth=getAuth(app),$=id=>document.getElementById(id);
let master=false,connected=false,loaded=false,readError="",items={},selected=null,scale=1,x=0,y=0,drag=null,edit=false;
const kinds={island:"Mapa / ilha",object:"Construção / objeto",roof:"Telhado",token:"Personagem / dragão"};
const layers={island:0,object:10,roof:30,token:40};
const kind=o=>Object.hasOwn(kinds,o?.kind)?o.kind:"island";
const num=(n,f=0)=>Number.isFinite(Number(n))?Number(n):f;
const limit=(n,a,b)=>Math.max(a,Math.min(b,n));
const path=id=>"mapa/ilhas/"+id;
const safeImage=s=>typeof s==="string"&&/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(s);
function report(e){$("error").textContent=e?.message||String(e)}
function status(){$("status").textContent=readError?readError:!connected?"Desconectado":!loaded?"Conectado — carregando mapa":"Conectado — "+(master?"mestre":"jogador")+" · sincronização ao vivo"}
function transform(){$("world").style.transform="translate("+x+"px,"+y+"px) scale("+scale+")";$("zoom").textContent=Math.round(scale*100)+"%"}
const locked=o=>o?.locked===true;
function syncSelection(){const o=items[selected];$("selection").hidden=!master||!o;if(!master||!o)return;$("selectionName").textContent=o.name+" — "+kinds[kind(o)];$("size").value=num(o.width,280);$("rotation").value=num(o.rotation);$("roofControls").hidden=kind(o)!=="roof";$("roofState").textContent=o.roofMode==="off"?"Oculto":o.roofMode==="faded"?"Transparente":"Visível";$("labelToggle").checked=o.showLabel!==false;$("lock").textContent=locked(o)?"Destravar":"Travar posição";$("resize").disabled=locked(o);$("delete").disabled=locked(o);$("posX").value=num(o.x);$("posY").value=num(o.y);$("posX").disabled=$("posY").disabled=locked(o)}
function render(){
 const world=$("world");world.replaceChildren();
 for(const [id,o] of Object.entries(items)){
 if(!o||typeof o!=="object")continue;
 const k=kind(o),el=document.createElement("div");el.className="asset "+k;el.dataset.id=id;el.style.left=num(o.x)+"px";el.style.top=num(o.y)+"px";el.style.width=limit(num(o.width,280),12,16000)+"px";el.style.zIndex=String(layers[k]);el.style.transform="translate(-50%,-50%) rotate("+num(o.rotation)+"deg)";
 if(k==="roof"){if(o.roofMode==="off")el.classList.add("off");if(o.roofMode==="faded")el.classList.add("faded");if(master&&edit&&$("roofEdit").checked)el.classList.add("editroof")}
 if(master&&selected===id)el.classList.add("selected");
 if(safeImage(o.image)){const img=document.createElement("img");img.src=o.image;img.alt=o.name||kinds[k];img.draggable=false;el.append(img)}
 if(o.showLabel!==false&&k!=="roof"){const label=document.createElement("span");label.className="label";label.textContent=o.name||kinds[k];el.append(label)}
 world.append(el);
 }
 $("empty").hidden=Object.keys(items).length>0;
 const list=$("assetList");list.replaceChildren(new Option("Selecionar elemento…",""));for(const [id,o] of Object.entries(items)){list.add(new Option((locked(o)?"🔒 ":"")+o.name,id))}list.value=selected||"";syncSelection()
}
onValue(ref(db,"mapa/ilhas"),s=>{items=s.val()||{};loaded=true;readError="";if(selected&&!items[selected])selected=null;render();status()},e=>{readError="Erro ao ler mapa: "+e.message;status()});
onValue(ref(db,".info/connected"),s=>{connected=!!s.val();status()});
onAuthStateChanged(auth,user=>{master=user?.uid===masterUID;$("editor").hidden=!master;$("logout").hidden=!user;$("login").hidden=!!user;if(!master)selected=null;render();status()});
$("login").onclick=()=>{$("loginDialog").showModal();$("loginError").textContent=""};
$("cancelLogin").onclick=()=>$("loginDialog").close();
$("loginForm").onsubmit=async e=>{e.preventDefault();$("loginSubmit").disabled=true;$("loginError").textContent="";try{const result=await signInWithEmailAndPassword(auth,$("email").value.trim(),$("password").value);if(result.user.uid!==masterUID){await signOut(auth);throw Error("Conta sem permissão de mestre.")}$("loginDialog").close()}catch(e){$("loginError").textContent=e.message}finally{$("password").value="";$("loginSubmit").disabled=false}};
$("logout").onclick=()=>signOut(auth).catch(report);
async function patch(fields){if(!master||!selected||!items[selected])return;try{await update(ref(db,path(selected)),fields)}catch(e){report(e)}}
$("assetList").onchange=()=>{selected=$("assetList").value||null;render()};
$("lock").onclick=()=>patch({locked:!locked(items[selected])});
$("lockMaps").onclick=async()=>{if(!master)return;try{const changes={};for(const [id,o] of Object.entries(items))if(kind(o)==="island")changes[id+"/locked"]=true;if(Object.keys(changes).length)await update(ref(db,"mapa/ilhas"),changes)}catch(e){report(e)}};
$("resize").onclick=()=>{if(locked(items[selected]))return;patch({x:num($("posX").value),y:num($("posY").value),width:limit(num($("size").value,280),12,16000),rotation:limit(num($("rotation").value),-360,360)})};
$("labelToggle").onchange=()=>patch({showLabel:$("labelToggle").checked});
for(const mode of ["on","faded","off"])$("roof-"+mode).onclick=()=>patch({roofMode:mode});
$("delete").onclick=async()=>{if(master&&selected&&!locked(items[selected])&&confirm("Excluir este elemento do mapa para todos?"))try{await remove(ref(db,path(selected)));selected=null;render()}catch(e){report(e)}};
$("roofEdit").onchange=render;
$("mode").onclick=()=>{edit=!edit;$("mode").textContent=edit?"Mover objetos":"Navegar mapa";$("mode").classList.toggle("active",edit);render()};
$("kind").onchange=()=>{$("newWidth").value=({island:1200,object:150,roof:150,token:48})[$("kind").value]};
async function compress(file,k){
 const bitmap=await createImageBitmap(file);try{
 const c=document.createElement("canvas"),max=k==="island"?2200:900,ratio=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
 c.width=Math.max(1,Math.round(bitmap.width*ratio));c.height=Math.max(1,Math.round(bitmap.height*ratio));c.getContext("2d").drawImage(bitmap,0,0,c.width,c.height);
 let result=c.toDataURL("image/webp",.82);
 if(!safeImage(result)||result.length>2500000)throw Error("Imagem muito grande. Reduza o tamanho antes de enviar.");
 return result;
 }finally{bitmap.close()}
}
$("add").onclick=async()=>{if(!master)return;const file=$("image").files[0],name=$("name").value.trim(),k=$("kind").value;if(!file||!name)return report("Escolha nome e imagem.");$("add").disabled=true;$("error").textContent="";try{const image=await compress(file,k);const r=push(ref(db,"mapa/ilhas"));await set(r,{name,kind:k,image,x:-x/scale,y:-y/scale,width:limit(num($("newWidth").value,150),12,16000),rotation:0,showLabel:k==="island"||k==="token",roofMode:"on",locked:k==="island"});selected=r.key;$("name").value="";$("image").value="";render()}catch(e){report(e)}finally{$("add").disabled=false}};
function zoom(f){scale=limit(scale*f,.08,12);transform()}
$("plus").onclick=()=>zoom(1.25);$("minus").onclick=()=>zoom(.8);
$("center").onclick=()=>{x=y=0;scale=1;transform()};
const pointers=new Map();let pinch=null;
$("map").onpointerdown=e=>{
 if(e.button!==0&&e.pointerType==="mouse")return;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});$("map").setPointerCapture(e.pointerId);
 if(pointers.size===2){const p=[...pointers.values()];pinch={distance:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),scale,x,y,mx:(p[0].x+p[1].x)/2,my:(p[0].y+p[1].y)/2};drag=null;render();return}
 if(pointers.size>2||pinch)return;
 const el=e.target.closest(".asset"),candidate=master&&edit&&el?el.dataset.id:null,id=candidate&&!locked(items[candidate])?candidate:null;
 if(master&&edit&&candidate){selected=candidate;render()}
 drag={pointer:e.pointerId,id,sx:e.clientX,sy:e.clientY,ox:id?num(items[id].x):x,oy:id?num(items[id].y):y};
};
$("map").onpointermove=e=>{
 if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pinch&&pointers.size===2){const p=[...pointers.values()];const r=$("map").getBoundingClientRect();scale=limit(pinch.scale*Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)/Math.max(1,pinch.distance),.08,12);const f=scale/pinch.scale,cx=r.left+r.width/2,cy=r.top+r.height/2;x=(p[0].x+p[1].x)/2-cx-(pinch.mx-cx-pinch.x)*f;y=(p[0].y+p[1].y)/2-cy-(pinch.my-cy-pinch.y)*f;transform();return}
 if(!drag||drag.pointer!==e.pointerId||pinch)return;
 const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;
 if(drag.id){const el=[...$("world").children].find(a=>a.dataset.id===drag.id);if(el){el.style.left=drag.ox+dx/scale+"px";el.style.top=drag.oy+dy/scale+"px"}}else{x=drag.ox+dx;y=drag.oy+dy;transform()}
};
async function finish(e,cancel=false){pointers.delete(e.pointerId);if(pinch){if(!pointers.size)pinch=null;drag=null;return}if(!drag||drag.pointer!==e.pointerId)return;const d=drag;drag=null;if(cancel){render();return}if(d.id&&master&&items[d.id]&&!locked(items[d.id])){const dx=e.clientX-d.sx,dy=e.clientY-d.sy;if(Math.abs(dx)+Math.abs(dy)>2)try{await update(ref(db,path(d.id)),{x:d.ox+dx/scale,y:d.oy+dy/scale})}catch(e){report(e);render()}}}
$("map").onpointerup=e=>finish(e);$("map").onpointercancel=e=>finish(e,true);
$("map").addEventListener("wheel",e=>{e.preventDefault();zoom(e.deltaY<0?1.1:.9)},{passive:false});
$("mode").textContent="Navegar mapa";$("mode").classList.remove("active");transform();render();status();
