/* Imagen de vista previa (WhatsApp, Facebook) con el nombre, color, marco y letra de cada invitación. */
var LETRAS_VISTA = { caligrafica: ['Great Vibes', 150, ''], elegante: ['Playfair Display', 104, 'italic '], moderna: ['Cinzel', 82, ''] };

async function cargarLetras(){
  if(!document.getElementById('letras-vista')){
    await new Promise(function(ok){
      var l = document.createElement('link'); l.id = 'letras-vista'; l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Great+Vibes&family=Cinzel&family=Playfair+Display:ital@1&family=Cormorant+Garamond:wght@600&display=swap';
      l.onload = l.onerror = ok; document.head.appendChild(l);
    });
  }
  await Promise.all(['100px "Great Vibes"', '100px "Cinzel"', 'italic 100px "Playfair Display"', '600 40px "Cormorant Garamond"']
    .map(function(f){ return document.fonts.load(f); }));
}
/* Mezcla dos colores: p es la parte del primero (0 a 1) */
function mezcla(a, b, p){
  var r = '#';
  for(var i = 1; i < 7; i += 2) r += ('0' + Math.round(parseInt(a.substr(i, 2), 16) * p + parseInt(b.substr(i, 2), 16) * (1 - p)).toString(16)).slice(-2);
  return r;
}
function dibujarVista(d){
  var c = document.createElement('canvas'); c.width = 1200; c.height = 630;
  var x = c.getContext('2d');
  var acc = /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : '#b76e79';
  var portada = d.portada === 'minimal' ? 'crema' : d.portada;
  var marco = d.marco || (d.portada === 'minimal' ? 'lineas' : 'arco');
  var fondo = [mezcla(acc, '#ffffff', .55), '#ffffff'], texto = '#3b2f2f', nombre = acc, borde = acc;
  if(portada === 'noche'){ fondo = [mezcla(acc, '#1f1519', .38), '#1a1215']; texto = '#ffffff'; nombre = mezcla(acc, '#ffffff', .4); borde = mezcla(acc, '#ffffff', .55); }
  if(portada === 'color'){ fondo = [acc, mezcla(acc, '#000000', .72)]; texto = nombre = borde = '#ffffff'; }
  if(portada === 'crema') fondo = ['#fffaf5', '#fffaf5'];
  var g = x.createLinearGradient(0, 0, 200, 630); g.addColorStop(0, fondo[0]); g.addColorStop(1, fondo[1]);
  x.fillStyle = g; x.fillRect(0, 0, 1200, 630);

  /* Todo va al centro, para que se vea bien aunque WhatsApp recorte la imagen en cuadro */
  function caja(m, r){
    var i = 320 + m, a = 880 - m, ar = 28 + m, ab = 602 - m;
    x.beginPath(); x.moveTo(i, ab - 14); x.lineTo(i, ar + r);
    x.arcTo(i, ar, i + r, ar, r); x.lineTo(a - r, ar); x.arcTo(a, ar, a, ar + r, r);
    x.lineTo(a, ab - 14); x.arcTo(a, ab, a - 14, ab, 14); x.lineTo(i + 14, ab); x.arcTo(i, ab, i, ab - 14, 14);
    x.stroke();
  }
  x.strokeStyle = borde; x.lineWidth = 2.5;
  if(marco === 'lineas'){ [50, 580].forEach(function(y){ x.beginPath(); x.moveTo(320, y); x.lineTo(880, y); x.stroke(); }); }
  else if(marco === 'recto') caja(0, 24);
  else if(marco === 'doble'){ caja(0, 24); caja(9, 18); }
  else caja(0, 280);

  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = texto;
  x.font = '600 34px "Cormorant Garamond", serif'; x.fillText('M I S', 600, 150);
  x.font = '600 50px "Cormorant Garamond", serif'; x.fillText('XV AÑOS', 600, 215);
  var f = LETRAS_VISTA[d.fuente] || LETRAS_VISTA.caligrafica, tam = f[1];
  var n = String(d.nombre || '');
  if(d.fuente === 'moderna') n = n.toUpperCase();
  do { x.font = f[2] + tam + 'px "' + f[0] + '", serif'; tam -= 4; } while(x.measureText(n).width > 490 && tam > 30);
  x.fillStyle = nombre; x.fillText(n, 600, 355, 500);
  x.fillStyle = texto; x.font = '600 46px "Cormorant Garamond", serif';
  x.fillText(String(d.fecha || '').split('-').reverse().join(' / '), 600, 500);
  return c;
}
/* La usa el panel: crea y sube la imagen si falta o si cambió el diseño */
async function ponerVista(inv){
  try {
    var d = inv.datos;
    var marca = encodeURIComponent([d.nombre, d.fecha, d.color, d.portada, d.marco, d.fuente].join('|'));
    if(d.vista && d.vistaDe === marca) return inv;
    await cargarLetras();
    var img = await new Promise(function(ok, mal){ dibujarVista(d).toBlob(function(b){ b ? ok(b) : mal(); }, 'image/jpeg', .86); });
    var id = (await sb.auth.getSession()).data.session.user.id;
    var ruta = id + '/vista-' + Date.now() + '.jpg';
    var r = await sb.storage.from('fotos').upload(ruta, img, { contentType: 'image/jpeg' });
    if(r.error) throw r.error;
    var datos = Object.assign({}, d, { vista: sb.storage.from('fotos').getPublicUrl(ruta).data.publicUrl, vistaDe: marca });
    var u = await sb.from('invitaciones').update({ datos: datos }).eq('id', inv.id).select('id,slug,datos').single();
    if(u.error) throw u.error;
    return u.data;
  } catch(e){ console.error('No se creó la vista previa', e); return inv; }
}
