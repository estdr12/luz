/** Server-only invitation codes and calendar configuration. */
export const invites = [
 {reserved:1,code:"J1dVvNgjOUuvboLC2Eo0VG2g"},
 {reserved:2,code:"wPM-_Lii2mvlutqVHkzM8nKm"},
 {reserved:3,code:"KNk5GCqZ-7pueLaiYhU9EwIh"},
 {reserved:4,code:"uFykQobjPAsBWuuGw_U4UQgO"},
 {reserved:5,code:"3__akaf4ri6nheIk_bxcIcw5"}
];
export const capacity = code=>typeof code==="string"?invites.find(i=>i.code===code)?.reserved??null:null;
export const deadline = new Date("2027-01-20T23:59:59-07:00").getTime();
export function json(data,status=200,extra={}){
 return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer",...extra}})
}
export function sameOrigin(request){return request.headers.get("Origin")===new URL(request.url).origin}
export async function readJSON(request,max=2048){
 if(!request.headers.get("Content-Type")?.toLowerCase().includes("application/json"))throw Object.assign(new Error("Solicitud no válida."),{status:415});
 const declared=Number(request.headers.get("Content-Length")||0);if(declared>max)throw Object.assign(new Error("Solicitud demasiado larga."),{status:413});
 const reader=request.body?.getReader();if(!reader)throw Object.assign(new Error("Solicitud no válida."),{status:400});
 const parts=[];let count=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;count+=value.length;if(count>max){await reader.cancel();throw Object.assign(new Error("Solicitud demasiado larga."),{status:413})}parts.push(value)}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(count);let cursor=0;for(const part of parts){bytes.set(part,cursor);cursor+=part.length}
 try{return JSON.parse(new TextDecoder().decode(bytes))}catch{throw Object.assign(new Error("Solicitud no válida."),{status:400})}
}
export const receiptValid=id=>typeof id==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id);
