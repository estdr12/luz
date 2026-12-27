/* Arma el enlace de Google Maps con el lugar y la dirección. No necesita llave. */
(function(){
  var BASE = 'https://www.google.com/maps/search/?api=1&query=';
  function campo(k){ return document.querySelector('[data-k="' + k + '"]'); }

  function comprobar(g){
    var m = campo(g + '.mapa'); if(!m) return;
    var a = m.parentNode.querySelector('.ver-mapa');
    if(!a){
      a = document.createElement('a'); a.className = 'ver-mapa';
      a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Comprobar en el mapa';
      a.style.cssText = 'display:inline-block;margin-top:8px;font-weight:600;font-size:15px;color:var(--acc,#a85a69)';
      m.after(a);
    }
    var ok = /^https?:\/\//i.test(m.value);
    a.hidden = !ok; if(ok) a.href = m.value; else a.removeAttribute('href');
  }

  document.addEventListener('input', function(ev){
    var r = /^(ceremonia|recepcion)\.(lugar|direccion|mapa)$/.exec(ev.target.dataset.k || '');
    if(!r) return;
    var g = r[1], m = campo(g + '.mapa'); if(!m) return;
    // Si la persona pegó su propio enlace, se respeta
    if(r[2] !== 'mapa' && (!m.value || m.value.indexOf(BASE) === 0)){
      var texto = [campo(g + '.lugar'), campo(g + '.direccion')]
        .map(function(el){ return el ? el.value.trim() : ''; }).filter(Boolean).join(', ');
      m.value = texto ? BASE + encodeURIComponent(texto) : '';
      m.dispatchEvent(new Event('input', { bubbles: true }));   // así el formulario guarda el enlace
    } else comprobar(g);
  });

  // Muestra el botón también al volver a un paso o al abrir una invitación guardada
  new MutationObserver(function(cambios){
    if(cambios.some(function(c){ return [].some.call(c.addedNodes, function(n){ return n.querySelector && n.querySelector('[data-k$=".mapa"]'); }); })){
      comprobar('ceremonia'); comprobar('recepcion');
    }
  }).observe(document.body, { childList: true, subtree: true });
})();
