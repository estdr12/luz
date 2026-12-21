const encoder=new TextEncoder();
export const configReady=env=>typeof env.ANA_PAULA_ADMIN_PASSWORD==="string"&&env.ANA_PAULA_ADMIN_PASSWORD.length>=16&&typeof env.ANA_PAULA_SESSION_SECRET==="string"&&env.ANA_PAULA_SESSION_SECRET.length>=32&&!!env.ANA_PAULA_DB;
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
function unhex(s){if(!/^[a-f0-9]{64}$/.test(s))return null;return new Uint8Array(s.match(/../g).map(x=>parseInt(x,16)))}
async function key(secret){return crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"])}
export async function sign(secret,text){return hex(await crypto.subtle.sign("HMAC",await key(secret),encoder.encode(text)))}
export async function checkPassword(env,value){if(typeof value!=="string"||value.length>256)return false;const k=await key(env.ANA_PAULA_SESSION_SECRET);const expected=await crypto.subtle.sign("HMAC",k,encoder.encode(env.ANA_PAULA_ADMIN_PASSWORD));return crypto.subtle.verify("HMAC",k,expected,encoder.encode(value))}
export const COOKIE="__Secure-ana_paula_admin";
export const cookie=(token,maxAge)=>COOKIE+"="+token+"; Path=/ana-paula/api/admin; Secure; HttpOnly; SameSite=Strict; Max-Age="+maxAge;
export async function makeSession(env){const maxAge=28800,expires=Math.floor(Date.now()/1000)+maxAge;const nonce=hex(crypto.getRandomValues(new Uint8Array(16))),payload=expires+"."+nonce;return cookie(payload+"."+await sign(env.ANA_PAULA_SESSION_SECRET,payload),maxAge)}
export async function authorized(request,env){
 if(!configReady(env))return false;
 const raw=request.headers.get("Cookie")||"",token=raw.split(/;\s*/).find(p=>p.startsWith(COOKIE+"="))?.slice(COOKIE.length+1);
 if(!token)return false;
 const parts=token.split(".");if(parts.length!==3||!/^\d{10}$/.test(parts[0])||!/^[a-f0-9]{32}$/.test(parts[1]))return false;
 const exp=Number(parts[0]),now=Math.floor(Date.now()/1000);if(exp<=now||exp>now+28800)return false;
 const sig=unhex(parts[2]);if(!sig)return false;
 return crypto.subtle.verify("HMAC",await key(env.ANA_PAULA_SESSION_SECRET),sig,encoder.encode(parts[0]+"."+parts[1]));
}
