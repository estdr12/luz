# Ana Paula · Mis XV — Cloudflare Pages + D1
## 1. Contenido
- `ana-paula/index.html`: invitación final, diseño y animaciones, formulario.
- `ana-paula/assets/`: las nueve fotografías, canción MP3, ilustraciones y fuentes.
- `ana-paula/admin/index.html`: panel de administración con contraseña.
- `ana-paula/admin/admin.css`, `admin.js`, `export-confirmations.js`: estilo, lógica y exportación Excel.
- `functions/`: API de Cloudflare Pages para validar pases, guardar respuestas y proteger el panel.
- `base-de-datos.sql`: esquema D1; no incluye datos de prueba.

## 2. Copia a tu repositorio de GitHub
No reemplaces tu sitio existente. Descomprime el ZIP fuera de tu repositorio.
En Cloudflare, abre Workers & Pages > tu proyecto Pages > Settings > Build & deployments. Identifica el directorio raíz del proyecto y su directorio de salida (Build output directory).
- Si publicas directamente la raíz (.) del repositorio, copia `ana-paula/` allí.
- Si tu sitio publica `public/` directamente, copia `ana-paula/` dentro de `public/`.
- Si tienes un proceso de compilación, coloca `ana-paula/` en la carpeta de recursos estáticos que ese proceso copia al directorio de salida (frecuentemente `public/`); comprueba que se conserve la ruta `/ana-paula/`.
- Copia o combina `functions/` en la RAÍZ del proyecto Pages (no dentro de public, dist o ana-paula). Conserva las funciones existentes. No cambies tu configuración de compilación actual.
- Conserva el SQL y esta guía fuera de la carpeta pública; solo se necesitan para instalar la base.
- Si ya existe un archivo `_routes.json` en tu salida, comprueba que incluya `/ana-paula/api/*` y que no lo excluya. No sobrescribas tus rutas existentes. Si tu sitio usa un `_worker.js` en modo avanzado, hace falta integrar estas rutas en ese Worker en lugar de usar Pages Functions separadas.
- No subas contraseñas ni claves al repositorio. Si el repo es público, las fotos y el MP3 que subas serán visibles allí; usa un repo privado si corresponde.

Un sitio sin compilación que publica la raíz quedaría:
```
tu-repositorio/
├── index.html (tu página existente)
├── ana-paula/
│   ├── index.html
│   ├── assets/
│   └── admin/
│       ├── index.html
│       ├── admin.css
│       ├── admin.js
│       └── export-confirmations.js
└── functions/
    ├── _lib/
    │   ├── ana-paula-auth.js
    │   └── ana-paula-schema.js
    └── ana-paula/api/
        ├── rsvp.js
        └── admin/
            ├── session.js
            └── confirmaciones.js
```
Conserva las demás carpetas y archivos de tu sitio.

## 3. Crear la base de datos D1
1. En https://dash.cloudflare.com/ elige tu cuenta.
2. Storage & databases > D1 SQL Database > Create database.
3. Nombre sugerido: `ana-paula-rsvp`.
4. Abre la base nueva y la pestaña Console. Copia el contenido completo de `base-de-datos.sql` y ejecútalo. Se crean dos tablas: confirmations y admin_login_attempts. El script no borra datos.
5. Vuelve a Workers & Pages > tu proyecto Pages > Settings > Bindings > Add > D1 database.
6. En el entorno Production, escribe el nombre de variable EXACTO `ANA_PAULA_DB` y selecciona la base creada. Guarda. Si usas despliegues Preview para pruebas, configura allí otra base separada (ejecuta el mismo SQL).

## 4. Configurar acceso privado
En el proyecto Pages > Settings > Variables and Secrets agrega estos dos valores como secretos cifrados en Production (y en Preview solo si lo necesitas):
- `ANA_PAULA_ADMIN_PASSWORD`: crea una contraseña personal de mínimo 16 caracteres (máximo 256).
- `ANA_PAULA_SESSION_SECRET`: crea una clave aleatoria distinta, de al menos 32 caracteres. Puedes generar 64 caracteres con un gestor de contraseñas o ejecutar localmente `openssl rand -hex 32`.
No compartas estos secretos ni los guardes en GitHub. El acceso al panel dura 8 horas; los intentos fallidos se limitan.

## 5. Actualiza tu página
En GitHub Desktop, confirma los archivos nuevos (Commit) y envíalos a GitHub (Push origin). Cloudflare Pages debe generar un despliegue nuevo de tu proyecto conectado. Verifica que sea exitoso y que los bindings y secretos se hayan aplicado a ese despliegue.

## 6. Abre las páginas
- Panel: `https://TU-DOMINIO/ana-paula/admin/`
- Invitación: `https://TU-DOMINIO/ana-paula/`

Entra al panel con tu contraseña y utiliza los cinco botones "Copiar enlace" (1, 2, 3, 4 y 5 pases). Sustituye TU-DOMINIO por tu dominio real. Envía el enlace correspondiente a cada familia; cada enlace es reutilizable. La invitación sin código no permite confirmar. Los invitados no necesitan cuenta ni contraseña.
Las confirmaciones están permitidas hasta el 20 de enero de 2027, 23:59:59, hora de Hermosillo. El servidor impide enviar más personas que los pases reservados. El mensaje personalizado de confirmación permanece al actualizar en el mismo dispositivo y navegador, siempre que no se borren los datos locales. El panel muestra todas las respuestas registradas y exporta un .xlsx con las fechas de Hermosillo.

## 7. Comprobación
Prueba con una base separada de Preview si es posible: abre un enlace, confirma una familia de prueba, recarga la página, verifica la respuesta en el panel y descarga el Excel. Verifica también que al cerrar sesión no se puedan consultar las respuestas sin contraseña.
La base nueva empieza vacía; no copia las respuestas registradas en la versión de ChatGPT. El paquete conserva todas las fotos y el audio de la versión final. Por las reglas de reproducción de los navegadores, el audio comienza al tocar la portada y continúa en bucle. Abrir el HTML directamente desde tu computadora no permite enviar respuestas porque las funciones requieren Cloudflare.
Si el panel indica que no está configurado, revisa el binding, los secretos, que ejecutaste el SQL y que desplegaste nuevamente. Si no se encuentran las funciones, revisa la ubicación de functions y las rutas de Pages.

Documentación oficial:
- https://developers.cloudflare.com/pages/functions/get-started/
- https://developers.cloudflare.com/pages/functions/bindings/
- https://developers.cloudflare.com/pages/configuration/build-configuration/
- https://developers.cloudflare.com/d1/get-started/
