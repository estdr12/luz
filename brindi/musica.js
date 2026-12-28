/* Música de la invitación. En datos.musica se guarda:
   'cancion-1.mp3' (incluida en el sitio), el enlace de una canción propia en Supabase,
   'propia' (elegida en Crear y todavía sin subir) o '' (sin música). */

/* Cambia aquí los nombres que ve la gente. Los archivos van en la misma carpeta que las páginas. */
var CANCIONES = [
  { archivo: 'cancion-1.mp3', nombre: 'Canción 1' },
  { archivo: 'cancion-2.mp3', nombre: 'Canción 2' },
  { archivo: 'cancion-3.mp3', nombre: 'Canción 3' }
];

/* La canción propia espera en este navegador hasta que exista la cuenta */
function cajaMusica(valor){
  return new Promise(function(ok, mal){
    var a = indexedDB.open('brindi', 1);
    a.onupgradeneeded = function(){ a.result.createObjectStore('fotos'); };
    a.onerror = function(){ mal(a.error); };
    a.onsuccess = function(){
      var t = a.result.transaction('fotos', 'readwrite'), s = t.objectStore('fotos');
      var r = valor === undefined ? s.get('musica') : s.put(valor, 'musica');
      t.oncomplete = function(){ a.result.close(); ok(r.result); };
      t.onerror = function(){ mal(t.error); };
    };
  });
}
async function subirArchivoMusica(archivo){
  var id = (await sb.auth.getSession()).data.session.user.id;
  var ruta = id + '/' + Date.now() + '.mp3';
  var r = await sb.storage.from('musica').upload(ruta, archivo, { contentType: 'audio/mpeg' });
  if(r.error) throw r.error;
  return sb.storage.from('musica').getPublicUrl(ruta).data.publicUrl;
}
/* La usa el panel: sube la canción que quedó pendiente en Crear */
async function subirMusica(inv){
  if(inv.datos.musica !== 'propia') return inv;
  try {
    var archivo = await cajaMusica();
    if(!archivo) return inv;
    var datos = Object.assign({}, inv.datos, { musica: await subirArchivoMusica(archivo) });
    var u = await sb.from('invitaciones').update({ datos: datos }).eq('id', inv.id).select('id,slug,datos').single();
    if(u.error) throw u.error;
    await cajaMusica(null);
    return u.data;
  } catch(e){ console.error('No se subió la canción', e); return inv; }
}

/* Selector: se monta en el campo «musica» de Crear y de Editar */
(function(){
  var MAX = 4 * 1024 * 1024;
  var BOTON = 'padding:8px 16px;border:1px solid var(--acc);border-radius:99px;background:transparent;color:var(--acc);font:600 14px var(--sans);cursor:pointer';
  var FILA = 'display:flex;gap:10px;align-items:center;margin:0;flex:1;cursor:pointer';
  function montar(campo){
    if(campo.dataset.listo) return; campo.dataset.listo = 1;
    var enCrear = Array.isArray(window.FOTOS);          // en Crear aún no hay cuenta: se sube después
    var caja = document.createElement('div');
    function opcion(valor, nombre){
      return '<div style="display:flex;gap:10px;align-items:center;margin-bottom:10px">' +
        '<label style="' + FILA + '"><input type="radio" name="brindi-musica" value="' + valor + '" style="width:auto;margin:0"><span>' + nombre + '</span></label>' +
        (valor ? '<button type="button" data-oir="' + valor + '" style="' + BOTON + '">▶ Escuchar</button>' : '') + '</div>';
    }
    caja.innerHTML = opcion('', 'Sin música') +
      CANCIONES.map(function(c){ return opcion(c.archivo, c.nombre); }).join('') +
      '<div class="mia" hidden style="margin-bottom:10px"><p style="margin:0 0 6px">✓ Tu canción está elegida</p><audio controls preload="none" style="width:100%"></audio></div>' +
      '<button type="button" class="abrir" style="' + BOTON + '">¿Tienes tu canción? Subir archivo</button>' +
      '<div class="subir" hidden style="margin-top:12px">' +
        '<label style="display:flex;gap:10px;align-items:flex-start;margin-bottom:10px;font-size:14px"><input type="checkbox" style="width:auto;margin-top:4px"><span>Confirmo que tengo permiso para usar esta canción</span></label>' +
        '<label class="fbtn">Elegir MP3 (máximo 4 MB)<input type="file" accept="audio/mpeg,.mp3" disabled></label>' +
      '</div><p class="fmsg" role="status"></p>';
    campo.after(caja);
    var mia = caja.querySelector('.mia'), audioMio = mia.querySelector('audio'), subir = caja.querySelector('.subir'),
        ok = caja.querySelector('input[type="checkbox"]'), file = caja.querySelector('input[type="file"]'),
        msg = caja.querySelector('.fmsg'), prueba = new Audio(), sonando = null;
    function parar(){ prueba.pause(); if(sonando) sonando.textContent = '▶ Escuchar'; sonando = null; }
    function propia(v){ return v === 'propia' || /^https:/.test(v); }
    function pintar(){
      var v = campo.value;
      [].forEach.call(caja.querySelectorAll('input[type="radio"]'), function(r){ r.checked = r.value === v; });
      mia.hidden = !propia(v);
      if(/^https:/.test(v)) audioMio.src = v;
      else if(v === 'propia') cajaMusica().then(function(a){ if(a) audioMio.src = URL.createObjectURL(a); }).catch(function(){});
    }
    function poner(v){ campo.value = v; campo.dispatchEvent(new Event('input', { bubbles: true })); pintar(); }
    caja.addEventListener('change', function(ev){ if(ev.target.type === 'radio'){ audioMio.pause(); msg.textContent = ''; poner(ev.target.value); } });
    caja.addEventListener('click', function(ev){
      var b = ev.target.closest('[data-oir]'); if(!b) return;
      var otra = sonando !== b; parar();
      if(!otra) return;
      sonando = b; b.textContent = '❚❚ Pausar'; prueba.src = b.dataset.oir;
      prueba.play().catch(function(){ parar(); msg.textContent = 'No se pudo reproducir esa canción.'; });
    });
    prueba.addEventListener('ended', parar);
    new MutationObserver(function(){ if(!caja.isConnected) parar(); }).observe(document.body, { childList: true, subtree: true });
    caja.querySelector('.abrir').addEventListener('click', function(){ subir.hidden = !subir.hidden; });
    ok.addEventListener('change', function(){ file.disabled = !ok.checked; });
    file.addEventListener('change', async function(ev){
      ev.stopPropagation();
      var a = file.files[0]; if(!a) return;
      if(!/\.mp3$/i.test(a.name) && a.type !== 'audio/mpeg'){ msg.textContent = 'Elige un archivo MP3.'; file.value = ''; return; }
      if(a.size > MAX){ msg.textContent = 'La canción pesa más de 4 MB.'; file.value = ''; return; }
      file.disabled = true; parar(); msg.textContent = 'Agregando…';
      try {
        if(enCrear){ await cajaMusica(a); poner('propia'); msg.textContent = 'Se subirá al crear tu cuenta.'; }
        else { poner(await subirArchivoMusica(a)); msg.textContent = 'Listo. Guarda los cambios.'; }
        subir.hidden = true;
      } catch(e){ console.error(e); msg.textContent = 'No se pudo agregar. Intenta otra vez.'; }
      file.disabled = !ok.checked; file.value = '';
    });
    pintar();
  }
  function buscar(){ var c = document.querySelector('input[data-k="musica"]'); if(c) montar(c); }
  new MutationObserver(buscar).observe(document.body, { childList: true, subtree: true });
  buscar();
})();
