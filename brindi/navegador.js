/* Aviso para quien abre Brindi dentro de Facebook, Instagram, Messenger o TikTok:
   ahí Google suele bloquear el inicio de sesión y las fotos no pasan a otro navegador. */
(function(){
  var ua = navigator.userAgent || '';
  if(!/FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|BytedanceWebview/i.test(ua)) return;
  var st = document.createElement('style');
  st.textContent =
    '#google,#google+.or{display:none!important}' +
    '.nav-av{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:1200;max-width:440px;margin:0 auto;background:#fff;color:#2a2125;border:2px solid #a85a69;border-radius:24px;padding:20px;text-align:center;box-shadow:0 14px 40px rgba(42,33,37,.28);font:400 15px/1.5 \'DM Sans\',system-ui,sans-serif}' +
    '.nav-av b{display:block;font:500 21px/1.3 \'Playfair Display\',Georgia,serif;margin-bottom:6px}' +
    '.nav-av p{margin:0 0 14px}' +
    '.nav-av a,.nav-av button{display:block;width:100%;box-sizing:border-box;border-radius:99px;padding:13px;font:600 16px \'DM Sans\',system-ui,sans-serif;text-decoration:none;cursor:pointer}' +
    '.nav-av .si{border:0;background:#a85a69;color:#fff}' +
    '.nav-av .no{margin-top:8px;border:0;background:none;color:#6e6468}';
  document.head.appendChild(st);
  try { if(sessionStorage.getItem('brindi_nav_ok')) return; } catch(e){}

  var android = /Android/i.test(ua);
  var caja = document.createElement('div'); caja.className = 'nav-av';
  caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-label', 'Abre Brindi en tu navegador');
  caja.innerHTML = '<b>Abre Brindi en ' + (android ? 'Chrome' : 'Safari') + '</b>' +
    '<p>Así no pierdes tus fotos ni tu canción y puedes entrar con Google.' +
    (android ? '' : ' Toca el menú <strong>⋯</strong> y elige «Abrir en navegador», o copia el enlace y pégalo en Safari.') + '</p>' +
    (android
      ? '<a class="si" href="intent://' + location.host + location.pathname + location.search.replace(/"/g, '%22') + '#Intent;scheme=https;package=com.android.chrome;end">Abrir en Chrome</a>'
      : '<button type="button" class="si">Copiar enlace</button>') +
    '<button type="button" class="no">Seguir aquí</button>';
  document.body.appendChild(caja);

  caja.querySelector('.no').addEventListener('click', function(){
    try { sessionStorage.setItem('brindi_nav_ok', '1'); } catch(e){}
    caja.remove();
  });
  var copiar = caja.querySelector('button.si');
  if(copiar) copiar.addEventListener('click', function(){
    var t = document.createElement('textarea'); t.value = location.href; t.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(t); t.select(); t.setSelectionRange(0, t.value.length);
    var ok = false; try { ok = document.execCommand('copy'); } catch(e){}
    t.remove();
    copiar.textContent = ok ? 'Enlace copiado' : 'Usa el menú ⋯ para abrirlo';
  });
})();
