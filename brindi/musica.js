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
  var CSS =
    '.mu-caja{margin-top:4px}' +
    '.mu-sel{display:flex;align-items:center;gap:12px;width:100%;padding:14px 18px;border:1px solid var(--line,#e2d9d0);border-radius:18px;background:#fff;color:var(--ink,#2a2125);font:600 16px var(--sans);text-align:left;cursor:pointer}' +
    '.mu-sel span{flex:1}.mu-sel i{font-style:normal;color:var(--acc);transition:transform .2s}.mu-sel[aria-expanded="true"] i{transform:rotate(180deg)}' +
    '.mu-lista{max-height:0;overflow:hidden;visibility:hidden;opacity:0;transform:translateY(-8px) scale(.98);margin:0;padding:0 6px;border:1px solid transparent;border-radius:22px;background:#fff;transition:max-height .35s ease,opacity .25s,transform .35s cubic-bezier(.2,.8,.2,1),margin .35s,padding .35s,visibility 0s .35s}' +
    '.mu-lista.abierta{max-height:420px;visibility:visible;opacity:1;transform:none;margin-top:8px;padding:6px;border-color:var(--line,#e2d9d0);box-shadow:0 10px 30px rgba(60,40,30,.08);transition-delay:0s}' +
    '@media(prefers-reduced-motion:reduce){.mu-lista,.mu-lista.abierta{transition:none}}' +
    '.mu-fila{display:flex;align-items:center;gap:8px;padding:4px;border-radius:16px}.mu-fila.on{background:var(--rose,#f1d6dc)}' +
    '.mu-op{flex:1;padding:12px;border:0;background:transparent;color:var(--ink,#2a2125);font:500 16px var(--sans);text-align:left;cursor:pointer}' +
    '.mu-fila.on .mu-op{font-weight:600}.mu-fila.on .mu-op::after{content:" ✓";color:var(--acc)}' +
    '.mu-caja .mu-permiso{display:flex;gap:12px;align-items:center;margin:0 0 12px;padding:14px 16px;border-radius:18px;background:#fff;border:1px solid var(--line,#e2d9d0);font:400 14px/1.4 var(--sans);cursor:pointer}' +
    '.mu-caja .mu-permiso input{appearance:none;-webkit-appearance:none;flex:none;width:24px;height:24px;margin:0;padding:0;border:2px solid var(--acc);border-radius:8px;background:#fff;cursor:pointer;display:grid;place-content:center}' +
    '.mu-caja .mu-permiso input:checked{background:var(--acc)}.mu-caja .mu-permiso input:checked::after{content:"✓";color:#fff;font:700 15px var(--sans)}' +
    '.mu-caja [hidden]{display:none!important}.mu-caja .fbtn:has(input:disabled){opacity:.5;cursor:default}';
  var estilo = document.createElement('style'); estilo.textContent = CSS; document.head.appendChild(estilo);
  function montar(campo){
    if(campo.dataset.listo) return; campo.dataset.listo = 1;
    var enCrear = Array.isArray(window.FOTOS);          // en Crear aún no hay cuenta: se sube después
    var caja = document.createElement('div');
    function opcion(valor, nombre){
      return '<div class="mu-fila"><button type="button" class="mu-op" data-valor="' + valor + '">' + nombre + '</button>' +
        (valor ? '<button type="button" data-oir="' + valor + '" style="' + BOTON + '">▶ Escuchar</button>' : '') + '</div>';
    }
    caja.className = 'mu-caja';
    caja.innerHTML = '<button type="button" class="mu-sel" aria-expanded="false">♪ <span></span><i>▾</i></button>' +
      '<div class="mu-lista">' + opcion('', 'Sin música') +
        CANCIONES.map(function(c){ return opcion(c.archivo, c.nombre); }).join('') + '</div>' +
      '<div class="mia" hidden style="margin-top:10px"><audio controls preload="none" style="width:100%"></audio></div>' +
      '<button type="button" class="abrir" style="' + BOTON + ';margin-top:12px">¿Tienes tu canción? Subir archivo</button>' +
      '<div class="subir" hidden style="margin-top:12px">' +
        '<label class="mu-permiso"><input type="checkbox"><span>Confirmo que tengo permiso para usar esta canción</span></label>' +
        '<label class="fbtn">Elegir MP3 (máximo 4 MB)<input type="file" accept="audio/mpeg,.mp3" disabled></label>' +
      '</div><p class="fmsg" role="status"></p>';
    campo.after(caja);
    var mia = caja.querySelector('.mia'), audioMio = mia.querySelector('audio'), subir = caja.querySelector('.subir'),
        ok = caja.querySelector('input[type="checkbox"]'), file = caja.querySelector('input[type="file"]'),
        sel = caja.querySelector('.mu-sel'), lista = caja.querySelector('.mu-lista'),
        msg = caja.querySelector('.fmsg'), prueba = new Audio(), sonando = null;
    function parar(){ prueba.pause(); if(sonando) sonando.textContent = '▶ Escuchar'; sonando = null; }
    function propia(v){ return v === 'propia' || /^https:/.test(v); }
    function pintar(){
      var v = campo.value;
      [].forEach.call(caja.querySelectorAll('.mu-op'), function(b){
        var on = b.dataset.valor === v; b.parentNode.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      });
      var elegida = CANCIONES.filter(function(c){ return c.archivo === v; })[0];
      sel.querySelector('span').textContent = elegida ? elegida.nombre : propia(v) ? 'Tu canción' : 'Elegir canción';
      mia.hidden = !propia(v);
      if(/^https:/.test(v)) audioMio.src = v;
      else if(v === 'propia') cajaMusica().then(function(a){ if(a) audioMio.src = URL.createObjectURL(a); }).catch(function(){});
    }
    function poner(v){ campo.value = v; campo.dispatchEvent(new Event('input', { bubbles: true })); pintar(); }
    function abrirLista(si){ lista.classList.toggle('abierta', si); sel.setAttribute('aria-expanded', si); if(!si) parar(); }
    sel.addEventListener('click', function(){ abrirLista(!lista.classList.contains('abierta')); });
    caja.addEventListener('click', function(ev){
      var b = ev.target.closest('.mu-op'); if(!b) return;
      audioMio.pause(); msg.textContent = ''; poner(b.dataset.valor); abrirLista(false);
    });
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
      } catch(e){ console.error(e); msg.textContent = 'No se pudo agregar. Intenta otra vez. (' + ((e && e.message) || 'error desconocido') + ')'; }
      file.disabled = !ok.checked; file.value = '';
    });
    pintar();
  }
  function buscar(){ var c = document.querySelector('input[data-k="musica"]'); if(c) montar(c); }
  new MutationObserver(buscar).observe(document.body, { childList: true, subtree: true });
  buscar();
})();
