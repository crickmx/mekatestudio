# Deploy en Plesk — studio.mekate.mx

App Next.js 13 (SSR) con Supabase + OpenAI. No es un sitio estático: corre como
proceso Node.js permanente (`server.js`), no basta con servir una carpeta `dist/`.

## 1. Subdominio + DNS
1. En Plesk, sobre el dominio `mekate.mx` → **Sitios web y dominios** → **Agregar subdominio**: `studio`.
2. Si el DNS de `mekate.mx` se administra fuera de Plesk (otro proveedor), crear ahí:
   - Registro **A** `studio` → IP del servidor Plesk, o
   - Registro **CNAME** `studio` → el hostname del servidor, según cómo ya esté configurado el resto de subdominios de mekate.mx.
3. Activar SSL (Let's Encrypt) para `studio.mekate.mx` desde Plesk una vez que el DNS resuelva.

## 2. Node.js en Plesk
En **Sitios web y dominios → studio.mekate.mx → Node.js**:
- **Versión de Node**: 18.x o 20.x LTS si está disponible (probado también en Node 22, funciona).
- **Modo de aplicación**: production
- **Raíz del documento**: la raíz del repo clonado (NO una carpeta `dist/`, aquí no aplica).
- **Raíz de la aplicación**: la misma raíz del repo.
- **Archivo de inicio de la aplicación**: `server.js`
- Guardar y dejar que Plesk genere su `app.js`/config de Passenger apuntando a `server.js`.

## 3. Deploy del código (Git)
- Conectar el repo `https://github.com/crickmx/mekatestudio` desde la pestaña **Git** de Plesk.
- Rama a desplegar: `claude/mekatestudio-plesk-migration-9b4mbz` por ahora (o `main` una vez que se haga merge).
- Configurar el hook de deploy automático (webhook) igual que se hizo para `beta.movi.digital` en jiromovi.
- Acción de deploy adicional (o manual la primera vez, desde el botón **NPM install** / consola SSH de Plesk):
  ```
  npm install
  npm run build
  ```
  Luego **Reiniciar la app** desde el panel de Node.js.

## 4. Variables de entorno (`.env`)
Subir manualmente en la raíz de la app (Plesk → Node.js → Variables de entorno, o archivo `.env` por SFTP) — **no se versiona**:

```
NEXT_PUBLIC_SUPABASE_URL=<url real del proyecto Supabase>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key real>
SUPABASE_SERVICE_ROLE_KEY=<service role key real>
NEXT_PUBLIC_BASE_URL=https://studio.mekate.mx
NEXT_PUBLIC_PLATFORM_DOMAIN=studio.mekate.mx
NEXT_PUBLIC_PLATFORM_CNAME_TARGET=studio.mekate.mx
NEXT_PUBLIC_PLATFORM_A_RECORD_IP=<IP del servidor, si se quiere ofrecer registro A a clientes con dominio propio>
OPENAI_API_KEY=<key real>
OPENAI_MODEL=gpt-4.1
OPENAI_IMAGE_MODEL=gpt-image-1
```

Sin `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` reales, la app compila pero truena en el navegador (mismo síntoma que en jiromovi/beta.movi.digital).

## 5. Supabase (proyecto ya existente del repo)
- Confirmar que `studio.mekate.mx` esté en **Authentication → URL Configuration → Site URL / Redirect URLs** del proyecto Supabase usado.
- Las Edge Functions (`generate-content-piece`, `save-content`) se despliegan aparte, directo a Supabase (`supabase functions deploy`) — no dependen de Plesk ni de este cambio.

## 6. Verificación post-deploy
- `https://studio.mekate.mx/login` responde 200 y carga el login.
- `https://studio.mekate.mx/dashboard` requiere sesión (redirige a login si no hay).
- Cualquier dominio de cliente publicado (`custom_domain` en `sites`) sigue resolviendo vía el middleware (`isPlatformHost` ahora reconoce `studio.mekate.mx` como el propio host de la plataforma).
