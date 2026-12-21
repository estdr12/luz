import {json,sameOrigin,readJSON} from "../../../_lib/ana-paula-schema.js";
import {configReady,authorized,makeSession,cookie,sign,checkPassword} from "../../../_lib/ana-paula-auth.js";
export async function onRequestGet({request,env}){if(!configReady(env))return json({error:"Configura la base D1 y los dos secretos del panel en Cloudflare."},503);return json({authenticated:await authorized(request,env)})}
export async function onRequestPost({request,env}){
 if(!sameOrigin(request))return json({error:"Origen no autorizado."},403);
 if(!configReady(env))return json({error:"El panel aún no tiene configurada su contraseña o base de datos."},503);
 let body;try{body=await readJSON(request,1024)}catch(e){return json({error:e.message},e.status||400)}
 const db=env.ANA_PAULA_DB,now=Math.floor(Date.now()/1000),id=await sign(env.ANA_PAULA_SESSION_SECRET,"login:"+ (request.headers.get("CF-Connecting-IP")||"local"));
 try{
  await db.prepare("DELETE FROM admin_login_attempts WHERE expires_at<=?").bind(now).run();
  const attempt=await db.prepare("INSERT INTO admin_login_attempts (key,attempts,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN expires_at<=? THEN 1 ELSE attempts+1 END,expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING attempts").bind(id,now+900,now,now).first();
  if(!attempt||attempt.attempts>8)return json({error:"Demasiados intentos. Espera 15 minutos e inténtalo nuevamente."},429,{"Retry-After":"900"});
  if(!await checkPassword(env,body?.password))return json({error:"Contraseña incorrecta."},401);
  await db.prepare("DELETE FROM admin_login_attempts WHERE key=?").bind(id).run();
  return json({authenticated:true},200,{"Set-Cookie":await makeSession(env)});
 }catch(e){console.error("Admin sign-in error",e);return json({error:"No fue posible iniciar sesión. Comprueba la base de datos."},503)}
}
export async function onRequestDelete({request}){if(!sameOrigin(request))return json({error:"Origen no autorizado."},403);return json({authenticated:false},200,{"Set-Cookie":cookie("",0)})}
