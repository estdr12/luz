import {capacity,deadline,json,sameOrigin,readJSON,receiptValid} from "../../_lib/ana-paula-schema.js";
export async function onRequestGet({request,env}){
 const params=new URL(request.url).searchParams,reserved=capacity(params.get("i"));
 if(!reserved)return json({error:"Abre el enlace de invitación que recibió tu familia."},404);
 if(!env.ANA_PAULA_DB)return json({error:"El sistema de confirmación todavía no está conectado."},503);
 let confirmed=null;const receipt=params.get("receipt");
 if(receiptValid(receipt)){
  try{confirmed=await env.ANA_PAULA_DB.prepare("SELECT family, attendees, reserved FROM confirmations WHERE id=? AND reserved=?").bind(receipt,reserved).first()||null}
  catch(e){console.error("RSVP receipt lookup",e);return json({error:"No se pudo consultar la confirmación."},503)}
 }
 return json({reserved,closed:Date.now()>deadline,confirmed});
}
export async function onRequestPost({request,env}){
 if(!sameOrigin(request))return json({error:"Origen no autorizado."},403);
 if(Date.now()>deadline)return json({error:"La fecha límite de confirmación ha terminado."},410);
 if(!env.ANA_PAULA_DB)return json({error:"El sistema de confirmación todavía no está conectado."},503);
 let body;try{body=await readJSON(request)}catch(e){return json({error:e.message},e.status||400)}
 const reserved=capacity(body?.code),family=typeof body?.family==="string"?body.family.trim().replace(/\s+/g," "):"",familyKey=family.normalize("NFKC").toLocaleLowerCase("es-MX"),attendees=body?.attendees,id=body?.id;
 if(!reserved||family.length<2||family.length>100||!Number.isInteger(attendees)||attendees<0||attendees>reserved||!receiptValid(id))return json({error:"Revisa el nombre de tu familia y el número de pases."},400);
 const db=env.ANA_PAULA_DB;
 try{
  const prior=await db.prepare("SELECT family_key, reserved, attendees FROM confirmations WHERE id=?").bind(id).first();
  if(prior)return prior.family_key===familyKey&&prior.reserved===reserved&&prior.attendees===attendees?json({ok:true,reserved,attendees}):json({error:"Ya se registró una respuesta con esta solicitud."},409);
  const result=await db.prepare("INSERT OR IGNORE INTO confirmations (id,family,family_key,reserved,attendees,created_at) VALUES (?,?,?,?,?,?)").bind(id,family,familyKey,reserved,attendees,new Date().toISOString()).run();
  if(result.meta.changes!==1){const after=await db.prepare("SELECT family_key, reserved, attendees FROM confirmations WHERE id=?").bind(id).first();if(after&&after.family_key===familyKey&&after.reserved===reserved&&after.attendees===attendees)return json({ok:true,reserved,attendees});return json({error:"Ya recibimos una respuesta de esta familia para este enlace. Contacta a los anfitriones si necesitas cambiarla."},409)}
  return json({ok:true,reserved,attendees},201)
 }catch(e){console.error("RSVP save error",e);return json({error:"No fue posible guardar tu respuesta. Inténtalo nuevamente."},503)}
}
