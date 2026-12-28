/* Mover las tarjetas del itinerario y de los padrinos (Crear y Editar): arrastrando o con las flechas. */
(function(){
  var st = document.createElement('style');
  st.textContent =
    '.it-fila{background:var(--bg,#f8f4ef);border-radius:20px;padding:10px}' +
    '.ot-barra{grid-column:1/-1;display:flex;align-items:center;gap:8px}' +
    '.ot-asa{flex:1;display:flex;align-items:center;gap:8px;min-height:40px;padding:0 6px;color:var(--mut,#6e6468);font:500 14px var(--sans);cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}' +
    '.ot-barra button{width:40px;height:40px;border:1px solid var(--line,#e2d9d0);border-radius:50%;background:#fff;color:var(--acc,#a85a69);font:600 18px var(--sans);cursor:pointer;padding:0}' +
    '.ot-barra button:disabled{opacity:.3;cursor:default}' +
    '.ot-mueve{box-shadow:0 12px 28px rgba(60,40,30,.18);outline:2px solid var(--acc,#a85a69)}';
  document.head.appendChild(st);

  function datos(fila){ return fila.classList.contains('it-fila') ? D.itin : D.padrinos; }
  function indice(fila){ return +(fila.classList.contains('it-fila') ? fila.dataset.row : fila.dataset.prow); }
  function filas(lista){ return [].slice.call(lista.children); }

  /* Deja los datos en el mismo orden que las tarjetas en pantalla */
  function guardar(lista){
    var f = filas(lista); if(!f.length) return;
    var arr = datos(f[0]), nuevo = f.map(function(x){ return arr[indice(x)]; });
    var cambio = nuevo.some(function(x, i){ return x !== arr[i]; });
    if(!cambio) return;
    var esItin = f[0].classList.contains('it-fila'), cont = lista.parentNode;
    arr.splice.apply(arr, [0, arr.length].concat(nuevo));
    if(esItin) itRender(); else pdRender();
    itSucio();
    cont.dispatchEvent(new Event('input', { bubbles: true }));   // actualiza el borrador
    if(typeof vista === 'function') vista();
  }
  var quieto = matchMedia('(prefers-reduced-motion: reduce)');
  /* La tarjeta se desliza desde donde estaba hasta su lugar nuevo */
  function animar(el, dy){
    if(!dy || quieto.matches || !el.animate) return;
    el.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  function mover(fila, paso){
    var lista = fila.parentNode, f = filas(lista), i = f.indexOf(fila), j = i + paso;
    if(j < 0 || j >= f.length) return;
    var cont = lista.parentNode, mia = fila.getBoundingClientRect().top, otra = f[j].getBoundingClientRect().top;
    lista.insertBefore(fila, paso < 0 ? f[j] : f[j].nextSibling);
    guardar(lista);                                        // vuelve a dibujar las tarjetas
    var nuevas = cont.querySelectorAll('.it-lista > *');
    animar(nuevas[j], mia - nuevas[j].getBoundingClientRect().top);
    animar(nuevas[i], otra - nuevas[i].getBoundingClientRect().top);
    var b = nuevas[j].querySelector('[data-mv="' + paso + '"]');
    if(b && !b.disabled) b.focus({ preventScroll: true });
  }
  function arrastrar(ev, fila){
    if(ev.button) return;
    ev.preventDefault();
    var lista = fila.parentNode, inicio = ev.clientY, base = fila.offsetTop, dy = 0;
    fila.classList.add('ot-mueve'); fila.style.position = 'relative'; fila.style.zIndex = 3;
    function colocar(y){ dy = y - inicio - (fila.offsetTop - base); fila.style.transform = 'translateY(' + dy + 'px) scale(1.02)'; }
    function cambiar(vecina, antesDe){
      var antes = vecina.offsetTop;
      lista.insertBefore(vecina, antesDe);
      animar(vecina, antes - vecina.offsetTop);
    }
    function seguir(e){
      var v = fila.previousElementSibling, r;
      if(v){ r = v.getBoundingClientRect(); if(e.clientY < r.top + r.height / 2) cambiar(v, fila.nextSibling); }
      v = fila.nextElementSibling;
      if(v){ r = v.getBoundingClientRect(); if(e.clientY > r.top + r.height / 2) cambiar(v, fila); }
      colocar(e.clientY);
    }
    function soltar(){
      document.removeEventListener('pointermove', seguir);
      document.removeEventListener('pointerup', soltar);
      document.removeEventListener('pointercancel', soltar);
      fila.style.transform = ''; animar(fila, dy);
      setTimeout(function(){
        fila.classList.remove('ot-mueve'); fila.style.position = fila.style.zIndex = '';
        if(lista.isConnected) guardar(lista);
      }, quieto.matches ? 0 : 290);
    }
    colocar(ev.clientY);
    document.addEventListener('pointermove', seguir);
    document.addEventListener('pointerup', soltar);
    document.addEventListener('pointercancel', soltar);
  }
  function preparar(){
    [].forEach.call(document.querySelectorAll('.it-fila, .pd-fila'), function(fila){
      if(!fila.querySelector('.ot-barra')){
        var barra = document.createElement('div'); barra.className = 'ot-barra';
        barra.innerHTML = '<span class="ot-asa">⠿ Arrastra para mover</span>' +
          '<button type="button" data-mv="-1" aria-label="Subir">↑</button><button type="button" data-mv="1" aria-label="Bajar">↓</button>';
        barra.firstChild.addEventListener('pointerdown', function(ev){ arrastrar(ev, fila); });
        barra.addEventListener('click', function(ev){ var b = ev.target.closest('[data-mv]'); if(b) mover(fila, +b.dataset.mv); });
        fila.appendChild(barra);
      }
      var b = fila.querySelectorAll('.ot-barra button'), arriba = !fila.previousElementSibling, abajo = !fila.nextElementSibling;
      if(b[0].disabled !== arriba) b[0].disabled = arriba;
      if(b[1].disabled !== abajo) b[1].disabled = abajo;
    });
  }
  new MutationObserver(preparar).observe(document.body, { childList: true, subtree: true });
  preparar();
})();
