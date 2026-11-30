/* Conexión a Supabase. Este archivo lo cargan todas las páginas (login, panel, invitación).
   La llave publishable es pública por diseño: la seguridad la dan las reglas RLS de la base. */

/* Se guarda ANTES de crear el cliente, porque Supabase limpia la URL al procesar el regreso de Google o del correo */
var VIENE_DE_AUTH = /access_token=|type=signup|[?&]code=/.test(location.hash + location.search);

var SUPABASE_URL = 'https://wonrwrobapixfuzzfnkm.supabase.co';
var SUPABASE_KEY = 'sb_publishable_ZhPqEbYvhyVxWaFVR4pPkw_FfKb9o0d';
var sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    /* Evita que en celulares la página se quede esperando un candado de la página anterior */
    lock: async function(name, acquireTimeout, fn){ return await fn(); }
  }
});
