/* Guardia de salida de Brindi.
   Antes de perder cambios sin guardar muestra una ventana con el estilo de Brindi, tanto al tocar un enlace
   o botón de regreso como al usar el botón «atrás» del navegador o del teléfono.
   Uso:  Guardia.iniciar({ haySinGuardar, descartar, destino, titulo, texto, seguir, salir, clave, guardar, restaurar })
         Guardia.preguntar(fn)  → pide confirmación y, si la persona sale, ejecuta fn
         Guardia.salirA(url)    → va a url, pidiendo confirmación si hay cambios sin guardar
         Guardia.restaurar()    → recupera el borrador guardado (la página lo llama cuando ya está lista)
   Borrador automático (opcional): si se pasan clave (texto o función), guardar() → objeto y restaurar(objeto),
   lo escrito se guarda en sessionStorage mientras haya cambios. Al recargar no se pierde nada y ya no sale el aviso del navegador. */
var Guardia = (function(){
  var cfg = null, empujado = false, saliendo = false, velo = null, focoPrevio = null, alSalir = null;
  var listo = false, persistido = false, timer = null;

  var CSS =
    '.gd-velo{position:fixed;inset:0;z-index:1000;background:rgba(42,33,37,.5);display:flex;align-items:flex-end;justify-content:center;animation:gdFade .2s ease-out}' +
    '.gd-velo[hidden]{display:none!important}' +
    '.gd-hoja{width:100%;max-width:440px;background:#fff;border-radius:28px 28px 0 0;padding:30px 24px calc(24px + env(safe-area-inset-bottom,0px));text-align:center;outline:none;animation:gdSube .3s cubic-bezier(.2,.8,.2,1)}' +
    '@media(min-width:640px){.gd-velo{align-items:center}.gd-hoja{border-radius:28px;padding-bottom:28px}}' +
    '@keyframes gdFade{from{opacity:0}}' +
    '@keyframes gdSube{from{transform:translateY(40px);opacity:0}}' +
    '.gd-ico{width:56px;height:56px;border-radius:50%;background:var(--rose,#f1d6dc);display:flex;align-items:center;justify-content:center;margin:0 auto 14px}' +
    '.gd-ico svg{width:26px;height:26px;fill:none;stroke:var(--acc,#a85a69);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
    '.gd-hoja h2{margin:0 0 8px;font:500 24px/1.25 var(--serif,Georgia,serif);color:var(--ink,#2a2125)}' +
    '.gd-hoja p{margin:0 0 22px;font:400 16px/1.55 var(--sans,system-ui,sans-serif);color:var(--mut,#6e6468)}' +
    '.gd-hoja button{display:block;width:100%;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
    '.gd-seguir{border:0;border-radius:99px;background:var(--acc,#a85a69);color:#fff;padding:16px;font:600 17px var(--sans,system-ui,sans-serif);box-shadow:0 10px 24px rgba(168,90,105,.3)}' +
    '.gd-salir{margin-top:10px;border:1px solid var(--line,#e2d9d0);border-radius:99px;background:#fff;color:#b3261e;padding:14px;font:600 16px var(--sans,system-ui,sans-serif)}' +
    '.gd-hoja button:focus:not(:focus-visible){outline:none}' +
    '.gd-hoja button:focus-visible{outline:2px solid var(--acc,#a85a69);outline-offset:3px}' +
    '@media(prefers-reduced-motion:reduce){.gd-velo,.gd-hoja{animation:none}}';

  function construir(){
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    velo = document.createElement('div'); velo.className = 'gd-velo'; velo.hidden = true;
    velo.innerHTML =
      '<div class="gd-hoja" role="alertdialog" aria-modal="true" aria-labelledby="gd-t" aria-describedby="gd-p" tabindex="-1">' +
        '<div class="gd-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 4H5v16h4"/><path d="M16 8l4 4-4 4"/><path d="M20 12H9"/></svg></div>' +
        '<h2 id="gd-t"></h2><p id="gd-p"></p>' +
        '<button type="button" class="gd-seguir"></button>' +
        '<button type="button" class="gd-salir"></button>' +
      '</div>';
    document.body.appendChild(velo);
    velo.querySelector('.gd-seguir').addEventListener('click', cerrar);
    velo.querySelector('.gd-salir').addEventListener('click', function(){
      var f = alSalir; cerrar(); if(f) f();
    });
    velo.addEventListener('click', function(ev){ if(ev.target === velo) cerrar(); });   // tocar fuera = seguir en la página
    velo.addEventListener('keydown', function(ev){
      if(ev.key === 'Escape'){ ev.preventDefault(); cerrar(); return; }
      if(ev.key !== 'Tab') return;                                                     // el foco no se escapa de la ventana
      var b = velo.querySelectorAll('button'), a = b[0], z = b[b.length - 1];
      if(ev.shiftKey && document.activeElement === a){ ev.preventDefault(); z.focus(); }
      else if(!ev.shiftKey && document.activeElement === z){ ev.preventDefault(); a.focus(); }
      else if(document.activeElement === velo.firstChild){ ev.preventDefault(); (ev.shiftKey ? z : a).focus(); }
    });
  }

  function preguntar(fnSalir){
    if(!velo) construir();
    if(!velo.hidden) return;
    focoPrevio = document.activeElement; alSalir = fnSalir || null;
    velo.querySelector('#gd-t').textContent = (cfg && cfg.titulo) || '¿Salir sin guardar?';
    velo.querySelector('#gd-p').textContent = (cfg && cfg.texto) || 'Tienes cambios sin guardar. Si sales ahora, se perderán.';
    velo.querySelector('.gd-seguir').textContent = (cfg && cfg.seguir) || 'Seguir aquí';
    velo.querySelector('.gd-salir').textContent = (cfg && cfg.salir) || 'Salir sin guardar';
    velo.toggleAttribute('data-sin-salida', !!(cfg && cfg.sinSalida));
    velo.hidden = false; document.body.style.overflow = 'hidden';
    velo.querySelector('.gd-seguir').focus();                                           // el botón seguro es el que queda enfocado
  }
  function cerrar(){
    if(!velo || velo.hidden) return;
    velo.hidden = true; alSalir = null; document.body.style.overflow = '';
    if(focoPrevio && focoPrevio.focus) focoPrevio.focus();
  }
  function salirA(url){
    if(cfg && cfg.haySinGuardar()) preguntar(function(){ Promise.resolve(cfg.descartar()).then(function(){ location.href = url; }); });
    else location.href = url;
  }

  /* El botón «atrás» del navegador: se agrega una entrada al historial en cuanto hay cambios,
     para poder interceptar el regreso y preguntar antes de salir. */
  function revisar(){
    if(cfg.haySinGuardar() && !empujado){ history.pushState({ brindiGuardia: 1 }, '', location.href); empujado = true; }
  }
  function alPopstate(){
    if(saliendo || !empujado) return;
    /* Con pasos: si «atrás» cayó en otra entrada de esta misma página, no está saliendo */
    if(cfg.porPasos && history.state && history.state.brindiGuardia){ cerrar(); return; }
    if(cfg.haySinGuardar()){
      history.pushState({ brindiGuardia: 1 }, '', location.href);                       // nos quedamos aquí mientras la persona decide
      preguntar(function(){
        saliendo = true;
        Promise.resolve(cfg.descartar()).then(function(){
          if(cfg.porPasos){ location.replace(cfg.destino || 'index.html'); return; }   // con pasos se va directo, sin depender del historial
          history.go(-2);
          setTimeout(function(){ location.href = cfg.destino || 'index.html'; }, 400);  // si no había página anterior
        });
      });
    } else {
      saliendo = true; history.back();
    }
  }

  /* ---------- Borrador automático: sobrevive a recargar la página ---------- */
  function clave(){ var c = cfg && cfg.clave; return typeof c === 'function' ? c() : c; }
  function volcar(){
    if(!cfg || !listo || !cfg.guardar) return;
    var k = clave(); if(!k) return;
    try {
      if(cfg.haySinGuardar()){ sessionStorage.setItem(k, JSON.stringify(cfg.guardar())); persistido = true; }
      else { sessionStorage.removeItem(k); persistido = false; }
    } catch(e){ persistido = false; }
  }
  function agendar(){ if(!cfg.guardar) return; clearTimeout(timer); timer = setTimeout(volcar, 300); }
  function restaurar(){
    var ok = false;
    if(cfg && cfg.guardar && cfg.restaurar){
      var k = clave();
      try {
        var raw = k && sessionStorage.getItem(k);
        if(raw){ var o = JSON.parse(raw); if(o && typeof o === 'object'){ cfg.restaurar(o); ok = true; } }
      } catch(e){ try { sessionStorage.removeItem(k); } catch(_){} }
    }
    listo = true;
    if(ok){ revisar(); persistido = true; }
    return ok;
  }
  function limpiar(){ clearTimeout(timer); try { var k = clave(); if(k) sessionStorage.removeItem(k); } catch(e){} persistido = false; }
  /* Copia a «base» solo los campos que ya existen en ella y tienen el mismo tipo (protege contra datos viejos o dañados) */
  function fusionar(base, src){
    if(!src || typeof src !== 'object') return base;
    Object.keys(base).forEach(function(k){
      if(!(k in src)) return;
      var b = base[k], s = src[k];
      if(Array.isArray(b)){
        if(Array.isArray(s)) base[k] = s.slice(0, 30).filter(function(x){ return x && typeof x === 'object'; }).map(function(x){
          var o = {}; Object.keys(x).forEach(function(f){ if(typeof x[f] === 'string') o[f] = x[f].slice(0, 600); }); return o;
        });
      } else if(b && typeof b === 'object') fusionar(b, s);
      else if(typeof s === typeof b) base[k] = typeof s === 'string' ? s.slice(0, 600) : s;
    });
    return base;
  }

  function iniciar(opciones){
    cfg = opciones;
    if(history.state && history.state.brindiGuardia) empujado = true;    // al recargar, la entrada extra del historial sigue ahí
    ['input', 'change', 'click', 'keydown'].forEach(function(t){
      document.addEventListener(t, function(){ setTimeout(function(){ revisar(); agendar(); }, 0); }, true);
    });
    window.addEventListener('popstate', alPopstate);
    /* Enlaces de la página: se pregunta antes de salir */
    document.addEventListener('click', function(ev){
      if(ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      var a = ev.target.closest && ev.target.closest('a[href]'); if(!a) return;
      var h = a.getAttribute('href');
      if((a.target && a.target !== '_self') || a.hasAttribute('download') || !h || h.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(h)) return;
      if(!cfg.haySinGuardar()) return;
      ev.preventDefault();
      preguntar(function(){ Promise.resolve(cfg.descartar()).then(function(){ location.href = a.href; }); });
    });
    /* Cerrar la pestaña o recargar: aquí el navegador pone su propio aviso, que no se puede personalizar */
    window.addEventListener('pagehide', volcar);
    document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'hidden') volcar(); });
    /* Si el borrador quedó guardado, recargar no pierde nada y no hace falta avisar */
    window.addEventListener('beforeunload', function(ev){
      volcar();
      if(!saliendo && cfg.haySinGuardar() && !persistido){ ev.preventDefault(); ev.returnValue = ''; }
    });
  }

  return { asegurar: revisar, iniciar: iniciar, preguntar: preguntar, salirA: salirA, restaurar: restaurar, limpiar: limpiar, fusionar: fusionar };
})();
