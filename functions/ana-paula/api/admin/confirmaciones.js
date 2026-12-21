import {json,invites} from "../../../_lib/ana-paula-schema.js";
// Only a SHA-256 digest is retained here; the private access link is not part of the deployed files.
const accessDigest="a209b5fae869b637e055a69e21d4aae09f7e7c33758913e7a35b9bce21f735d1";
async function validAccess(request){
 const header=request.headers.get("Authorization")||"";
 if(!/^Bearer [A-Za-z0-9_-]{43}$/.test(header))return false;
 const digest=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(header.slice(7))));
 let diff=0;for(let i=0;i<digest.length;i++)diff|=digest[i]^parseInt(accessDigest.slice(i*2,i*2+2),16);
 return diff===0;
}
export async function onRequestGet({request,env}){
 if(!await validAccess(request))return json({error:"Abre el enlace privado del panel para acceder."},401);
 if(!env.ANA_PAULA_DB)return json({error:"No se encontró la conexión ANA_PAULA_DB en Cloudflare. Revisa el binding D1 de Production."},503);
 try{const result=await env.ANA_PAULA_DB.prepare("SELECT id,family,reserved,attendees,created_at FROM confirmations ORDER BY created_at DESC").all();return json({rows:result.results,invites:invites.map(i=>({reserved:i.reserved,url:"/ana-paula/?i="+encodeURIComponent(i.code)}))})}
 catch(e){console.error("Admin confirmations query",e);return json({error:"No fue posible consultar las confirmaciones."},503)}
}
