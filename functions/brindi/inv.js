/* Cloudflare Pages: antes de entregar la invitación, pone su nombre e imagen en la vista previa. */
const URL_BASE = 'https://wonrwrobapixfuzzfnkm.supabase.co';
const LLAVE = 'sb_publishable_ZhPqEbYvhyVxWaFVR4pPkw_FfKb9o0d';   // es pública, la misma de supabase-config.js

export async function onRequest(context) {
  const pagina = await context.next();
  try {
    const slug = (new URL(context.request.url).searchParams.get('i') || '').toLowerCase().trim();
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || pagina.status !== 200) return pagina;
    const r = await fetch(URL_BASE + '/rest/v1/rpc/get_invitacion', {
      method: 'POST',
      headers: { apikey: LLAVE, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_slug: slug }),
      signal: AbortSignal.timeout(2500)
    });
    const d = r.ok ? await r.json() : null;
    if (!d || !d.nombre) return pagina;

    const titulo = 'XV años de ' + d.nombre;
    const fecha = d.fecha ? d.fecha.split('-').reverse().join('/') + '. ' : '';
    const imagen = String(d.vista || '').startsWith(URL_BASE + '/storage/v1/object/public/fotos/') ? d.vista : '';
    const poner = (valor) => ({ element(e) { e.setAttribute('content', valor); } });

    let h = new HTMLRewriter()
      .on('title', { element(e) { e.setInnerContent(titulo); } })
      .on('meta[property="og:title"]', poner(titulo))
      .on('meta[property="og:image:alt"]', poner(titulo))
      .on('head', { element(e) {
        const texto = (fecha + 'Abre tu invitación y confirma tu asistencia.').replace(/[&<>"]/g, '');
        e.append('<meta property="og:description" content="' + texto + '">', { html: true });
      } });
    if (imagen) h = h
      .on('meta[property="og:image"]', poner(imagen))
      .on('meta[name="twitter:image"]', poner(imagen))
      .on('meta[property="og:image:type"]', poner('image/jpeg'));

    const nueva = h.transform(pagina);
    nueva.headers.delete('etag');
    return nueva;
  } catch (e) {
    return pagina;      // si algo falla, la invitación abre igual que siempre
  }
}
