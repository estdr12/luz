/* Animaciones de Brindi. No cambia colores, acomodo ni lógica: solo anima lo que antes cambiaba de golpe. */
(function(){
  if(!document.body.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var CURVA = 'cubic-bezier(.2,.8,.2,1)';
  var st = document.createElement('style');
  st.textContent = '.sv-fantasma,.sv-fantasma *{animation:none!important;transition:none!important;pointer-events:none!important}' +
    '.sv-fantasma .spin{animation:g .9s linear infinite!important}' +
    '.foto-full{aspect-ratio:auto 3/4}';          // aparta el espacio de la foto mientras se descarga
  document.head.appendChild(st);

  /* Mismo estilo de las animaciones de Brindi: cosas que suben, se deslizan o se despliegan */
  function mover(el, desde, ms, espera){
    el.animate([desde, { opacity: 1, translate: '0 0', scale: '1' }], { duration: ms || 320, delay: espera || 0, easing: CURVA, fill: 'backwards' });
  }
  function subir(el, px, espera){ mover(el, { opacity: 0, translate: '0 ' + px + 'px' }, 450, espera); }
  function escalonar(lista, px, paso){ [].slice.call(lista, 0, 10).forEach(function(e, i){ subir(e, px, i * paso); }); }
  function desplegar(el){
    var alto = el.offsetHeight; if(!alto) return;
    var antes = el.style.overflow; el.style.overflow = 'hidden';
    el.animate([{ height: '0px', translate: '0 -8px', scale: '.98' }, { height: alto + 'px', translate: '0 0', scale: '1' }], { duration: 350, easing: CURVA })
      .onfinish = function(){ el.style.overflow = antes; };
  }
  function aparecer(el){
    if(el.matches('#vLibre,#vPers')) return;        // las pestañas de compartir se animan en panel.html
    if(el.matches('.velo,.gd-velo')){                // las ventanas que ya tienen su entrada se dejan igual
      var h = el.firstElementChild;
      if(h && getComputedStyle(h).animationName === 'none')
        mover(h, getComputedStyle(el).alignItems === 'center' ? { opacity: 0, scale: '.9' } : { opacity: 0, translate: '0 40px' }, 300);
    }
    else if(el.matches('main')) escalonar(el.children, 24, 60);
    else if(el.id === 'vistaSesion') mover(el.closest('main') || el, { opacity: 0, scale: '.9' }, 300);   // igual que el aviso de sesión del inicio
    else if(el.id === 'vistaAuth') subir(el, 36);
    else if(el.matches('#vLibre,#vPers,#vMsg,#rPers,#fPers,[id^="vista"]')) mover(el, { opacity: .3, translate: '36px 0' });
    else if(el.matches('.estado')) return;
    else desplegar(el);
  }
  function esVentana(n){ return n.matches('.velo,.gd-velo,.nv-velo'); }
  function esAviso(n){ return n.matches('.nav-av') || (n.style.position === 'fixed' && n.style.zIndex === '900'); }

  /* Al cerrar: la hoja baja hasta salir de la pantalla. Se mueve una copia, así nada tiene que esperar */
  function despedir(el){
    var f = el.cloneNode(true), op = { duration: 300, easing: 'cubic-bezier(.4,0,.8,.4)', fill: 'forwards' };
    f.hidden = false; f.classList.add('sv-fantasma'); f.setAttribute('aria-hidden', 'true'); f.inert = true;
    document.body.appendChild(f);
    if(esVentana(el)){
      var fondo = getComputedStyle(f).backgroundColor;
      f.animate([{ backgroundColor: fondo }, { backgroundColor: 'transparent' }], op);
      var h = f.firstElementChild;
      if(h) h.animate(getComputedStyle(f).alignItems === 'center'
        ? [{ opacity: 1, scale: '1' }, { opacity: 0, scale: '.85' }]
        : [{ translate: '0 0' }, { translate: '0 100vh' }], op);
    } else f.animate([{ translate: '0 0' }, { translate: '0 160%' }], op);
    setTimeout(function(){ f.remove(); }, 310);
  }

  /* La pantalla de carga se desvanece y la portada entra por partes */
  var inicioGiro = null, circulo = document.querySelector('.estado .spin');
  var giro = circulo && circulo.getAnimations && circulo.getAnimations()[0];
  if(giro) giro.ready.then(function(){ inicioGiro = giro.startTime; }).catch(function(){});
  function desvanecer(carga){
    var f = carga.cloneNode(true); f.classList.add('sv-fantasma');
    f.style.cssText = 'position:fixed;inset:0;z-index:2000;max-width:480px;margin:0 auto;background:#fffaf5';
    document.body.appendChild(f);
    var nuevo = f.querySelector('.spin'), g = nuevo && nuevo.getAnimations && nuevo.getAnimations()[0];
    if(g && inicioGiro !== null) g.startTime = inicioGiro;          // sigue girando desde donde iba
    f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, delay: 200, easing: 'ease', fill: 'forwards' })
      .onfinish = function(){ f.remove(); };
  }

  function pasoActual(){ var b = document.querySelector('#steps [data-paso].on'); return b ? +b.dataset.paso : 0; }
  var pasoAntes = pasoActual();                    // para saber si en Crear se avanza o se regresa

  var tocado = 0;                                  // para animar listas solo cuando la persona hizo algo
  ['pointerdown', 'keydown', 'input'].forEach(function(t){ document.addEventListener(t, function(){ tocado = Date.now(); }, true); });

  new MutationObserver(function(cambios){
    var vistos = new Set();
    function una(el){ if(!vistos.has(el)){ vistos.add(el); aparecer(el); } }
    cambios.forEach(function(m){
      var el = m.target;
      if(el.nodeType !== 1 || el.closest('.sv-fantasma')) return;
      if(m.type === 'attributes'){
        var antes, ahora;
        if(m.attributeName === 'hidden'){ antes = m.oldValue !== null; ahora = el.hidden; }
        else { antes = /(^|\s)hide(\s|$)/.test(m.oldValue || ''); ahora = el.classList.contains('hide'); }
        if(antes === ahora) return;
        if(!ahora) una(el);
        else if(esVentana(el) && !el.hasAttribute('data-sin-salida')) despedir(el);
        return;
      }
      [].forEach.call(m.removedNodes, function(n){
        if(el === document.body && n.nodeType === 1 && !n.classList.contains('sv-fantasma') && (esVentana(n) || esAviso(n))) despedir(n);
      });
      if(!m.addedNodes.length) return;
      if(el.id === 'app' && el.querySelector(':scope > .hero')){                     // la invitación terminó de cargar
        var carga = [].filter.call(m.removedNodes, function(n){ return n.nodeType === 1 && n.matches('.estado'); })[0];
        if(carga){ desvanecer(carga); escalonar(el.querySelector(':scope > .hero').children, 40, 130); }
      }
      else if(el.id === 'form' && document.getElementById('steps')){                 // pasos de Crear
        var paso = pasoActual(), desde = { opacity: .3, translate: (paso < pasoAntes ? '36px' : '-36px') + ' 0' };   // avanzar: desde la izquierda; regresar: desde la derecha
        pasoAntes = paso;
        mover(el, desde);
        ['h', 'p'].forEach(function(i){ mover(document.getElementById(i), desde); });
      }
      else if(el.id === 'lista' && Date.now() - tocado < 1500) escalonar(el.children, 20, 45);
      else if(el.matches('.fb,.msg,.fmsg,#titulo,#sub') && !el.matches('#vistaAuth #titulo,#vistaAuth #sub') && !vistos.has(el)){  // textos e iconos: un pequeño rebote
        vistos.add(el); el.animate([{ scale: '.92' }, { scale: '1.04' }, { scale: '1' }], { duration: 300, easing: CURVA });
      }
    });
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ['hidden', 'class'] });

  document.addEventListener('load', function(ev){ if(ev.target.classList && ev.target.classList.contains('foto-full')) subir(ev.target, 24); }, true);
})();
