-- Espacio para las canciones: público para escuchar, solo MP3 de hasta 4 MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('musica', 'musica', true, 4194304, array['audio/mpeg'])
on conflict (id) do update set public = true, file_size_limit = 4194304, allowed_mime_types = array['audio/mpeg'];

drop policy if exists "musica subir propia" on storage.objects;
create policy "musica subir propia" on storage.objects for insert to authenticated
with check (bucket_id = 'musica' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "musica ver propia" on storage.objects;
create policy "musica ver propia" on storage.objects for select to authenticated
using (bucket_id = 'musica' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "musica borrar propia" on storage.objects;
create policy "musica borrar propia" on storage.objects for delete to authenticated
using (bucket_id = 'musica' and (storage.foldername(name))[1] = (select auth.uid())::text);
