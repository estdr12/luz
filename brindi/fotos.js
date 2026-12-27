/* Subir la foto de la quinceañera a Supabase Storage (bucket «fotos»). */
(function(){
  async function reducir(archivo){
    var img = await createImageBitmap(archivo);
    var f = Math.min(1, 1200 / Math.max(img.width, img.height));
    var c = document.createElement('canvas');
    c.width = Math.round(img.width * f); c.height = Math.round(img.height * f);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return new Promise(function(ok, mal){ c.toBlob(function(b){ b ? ok(b) : mal(); }, 'image/jpeg', .82); });
  }
  function montar(campo){
    if(campo.dataset.listo) return; campo.dataset.listo = 1;
    var caja = document.createElement('div');
    caja.innerHTML = '<img alt="Vista previa" style="max-width:160px;border-radius:18px;display:block;margin-bottom:10px">' +
      '<input type="file" accept="image/*" aria-label="Elegir foto"><button type="button" style="margin-top:8px">Quitar foto</button><p role="status"></p>';
    campo.after(caja);
    var img = caja.querySelector('img'), file = caja.querySelector('input'), quitar = caja.querySelector('button'), msg = caja.querySelector('p');
    function pintar(){ img.hidden = quitar.hidden = !campo.value; img.style.display = campo.value ? 'block' : 'none'; if(campo.value) img.src = campo.value; }
    function poner(url){ campo.value = url; campo.dispatchEvent(new Event('input', { bubbles: true })); pintar(); }
    quitar.addEventListener('click', function(){ file.value = ''; poner(''); msg.textContent = 'Guarda los cambios para quitarla.'; });
    file.addEventListener('change', async function(ev){
      ev.stopPropagation();
      var a = file.files[0]; if(!a) return;
      msg.textContent = 'Subiendo…';
      try {
        var u = (await sb.auth.getSession()).data.session.user.id;
        var ruta = u + '/' + Date.now() + '.jpg';
        var r = await sb.storage.from('fotos').upload(ruta, await reducir(a), { contentType: 'image/jpeg' });
        if(r.error) throw r.error;
        poner(sb.storage.from('fotos').getPublicUrl(ruta).data.publicUrl);
        msg.textContent = 'Foto lista. Guarda los cambios.';
      } catch(e){ msg.textContent = 'No se pudo subir la foto. Intenta con otra.'; }
    });
    pintar();
  }
  function buscar(){ var c = document.querySelector('input[data-k="foto"]'); if(c) montar(c); }
  new MutationObserver(buscar).observe(document.body, { childList: true, subtree: true });
  buscar();
})();
