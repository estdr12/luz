import {json,invites} from "../../../_lib/ana-paula-schema.js";
import {authorized,configReady} from "../../../_lib/ana-paula-auth.js";
export async function onRequestGet({request,env}){
 if(!configReady(env))return json({error:"El panel aún no está configurado."},503);
 if(!await authorized(request,env))return json({error:"Inicia sesión para consultar las respuestas."},401);
 try{const result=await env.ANA_PAULA_DB.prepare("SELECT id,family,reserved,attendees,created_at FROM confirmations ORDER BY created_at DESC").all();return json({rows:result.results,invites:invites.map(i=>({reserved:i.reserved,url:"/ana-paula/?i="+encodeURIComponent(i.code)}))})}
 catch(e){console.error("Admin confirmations query",e);return json({error:"No fue posible consultar las confirmaciones."},503)}
}
