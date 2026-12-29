/* Borra de Supabase las fotos que ya no usa ninguna invitación de la persona.
   quitadas: enlaces que se acaban de quitar; se borran de inmediato.
   Las demás fotos sin usar se borran solo si tienen más de un día, para no tocar una subida reciente sin guardar. */
function fotosDe(d){
  return [].concat((d && d.fotos) || [], (d && d.vista) || [], (d && d.foto) || [], (d && d.musica) || []).filter(Boolean);
}
async function limpiarFotos(quitadas){
  function archivo(u){ return decodeURIComponent(String(u).split('?')[0].split('/').pop()); }
  try {
    var ses = (await sb.auth.getSession()).data.session;
    if(!ses) return;
    var id = ses.user.id;
    var inv = await sb.from('invitaciones').select('datos');
    if(inv.error) throw inv.error;                 // si no sabemos cuáles se usan, no se borra nada
    var usadas = new Set();
    inv.data.forEach(function(x){ fotosDe(x.datos).forEach(function(u){ usadas.add(archivo(u)); }); });
    var fuera = new Set((quitadas || []).map(archivo));
    for(var cubo of ['fotos', 'musica']){
      var l = await sb.storage.from(cubo).list(id, { limit: 1000 });
      if(l.error) throw l.error;
      var borrar = l.data.filter(function(f){
        if(!f.id || usadas.has(f.name)) return false;
        return fuera.has(f.name) || Date.now() - Date.parse(f.created_at) > 864e5;
      }).map(function(f){ return id + '/' + f.name; });
      if(!borrar.length) continue;
      var r = await sb.storage.from(cubo).remove(borrar);
      if(r.error) throw r.error;
      if(r.data.length < borrar.length) console.warn('Faltaron fotos por borrar: revisa las políticas del bucket en Supabase');
    }
  } catch(e){ console.error('No se pudieron borrar fotos', e); }
}
