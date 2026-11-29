/* Conexión a Supabase. Este archivo lo cargan todas las páginas (login, panel, invitación).
   La llave publishable es pública por diseño: la seguridad la dan las reglas RLS de la base. */
var SUPABASE_URL = 'https://wonrwrobapixfuzzfnkm.supabase.co';
var SUPABASE_KEY = 'sb_publishable_ZhPqEbYvhyVxWaFVR4pPkw_FfKb9o0d';
var sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
