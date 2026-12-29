/* Transiciones suaves de Brindi. No cambia colores, acomodo ni lógica: solo anima lo que antes cambiaba de golpe. */
(function(){
  if(!document.body.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var CURVA = 'cubic-bezier(.2,.8,.2,1)';
  var st = document.createElement('style');
  st.textContent = '.sv-fantasma,.sv-fantasma *{animation:none!important;transition:none!important;pointer-events:none!important}' +
    '.foto-full{aspect-ratio:auto 3/4}';          // aparta el espacio de la foto mientras se descarga
  document.head.appendChild(st);

  function aparecer(el, sube){
    el.animate([{ opacity: 0, translate: '0 ' + (sube || 0) + 'px' }, { opacity: 1, translate: '0 0' }], { duration: 280, easing: CURVA });
  }
  function esVentana(n){ return n.matches('.velo,.gd-velo,.nv-velo'); }
  function esAviso(n){ return n.matches('.nav-av') || (n.style.position === 'fixed' && n.style.zIndex === '900'); }

  /* Una copia se desvanece mientras el original ya está cerrado, así nada tiene que esperar */
  function despedir(el){
    var f = el.cloneNode(true);
    f.hidden = false; f.classList.add('sv-fantasma'); f.setAttribute('aria-hidden', 'true'); f.inert = true;
    document.body.appendChild(f);
    f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
    if(esVentana(el) && f.firstElementChild)
      f.firstElementChild.animate([{ translate: '0 0' }, { translate: '0 40px' }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
    setTimeout(function(){ f.remove(); }, 230);
  }

  var tocado = 0;                                  // para animar listas solo cuando la persona hizo algo
  ['pointerdown', 'keydown', 'input'].forEach(function(t){ document.addEventListener(t, function(){ tocado = Date.now(); }, true); });

  new MutationObserver(function(cambios){
    var vistos = new Set();
    function una(el, sube){ if(!vistos.has(el)){ vistos.add(el); aparecer(el, sube); } }
    cambios.forEach(function(m){
      var el = m.target;
      if(el.nodeType !== 1 || el.closest('.sv-fantasma')) return;
      if(m.type === 'attributes'){
        var antes, ahora;
        if(m.attributeName === 'hidden'){ antes = m.oldValue !== null; ahora = el.hidden; }
        else { antes = /(^|\s)hide(\s|$)/.test(m.oldValue || ''); ahora = el.classList.contains('hide'); }
        if(antes === ahora) return;
        if(!ahora) una(el, el.matches('main,.velo,.gd-velo') ? 0 : 8);
        else if(esVentana(el)) despedir(el);
        return;
      }
      [].forEach.call(m.removedNodes, function(n){
        if(el === document.body && n.nodeType === 1 && !n.classList.contains('sv-fantasma') && (esVentana(n) || esAviso(n))) despedir(n);
      });
      if(!m.addedNodes.length) return;
      if(el.id === 'app' && el.querySelector(':scope > .hero, :scope > .estado')) una(el);           // la invitación
      else if(el.id === 'form' && document.getElementById('steps')){ una(el, 14); una(document.getElementById('h'), 8); una(document.getElementById('p'), 8); }
      else if(el.id === 'lista' && Date.now() - tocado < 1500) una(el, 8);                           // invitados
      else if(el.matches('button,.fb,.msg,.fmsg,#titulo,#sub')) una(el);                             // textos e iconos que cambian
    });
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ['hidden', 'class'] });

  document.addEventListener('load', function(ev){ if(ev.target.classList && ev.target.classList.contains('foto-full')) aparecer(ev.target); }, true);
})();
