# Despliegue en Dokploy

Landing estática de **Expensas Claras**, servida por Nginx dentro de un contenedor Docker. Imagen final ~50 MB.

## Estructura

```
.
├── Dockerfile              # imagen final (nginx:1.27-alpine + sitio)
├── nginx.conf              # config de nginx (gzip, healthcheck, headers)
├── docker-compose.yml      # opcional, sólo para probar local
├── .dockerignore
├── Landing.html            # index del sitio
├── Logo.html               # /logo
├── landing-app.jsx
├── landing-product-mock.jsx
├── tweaks-panel.jsx
└── brand/                  # logos SVG
```

## 1. Probar local

```bash
docker build -t expensas-claras-landing .
docker run --rm -p 8080:80 expensas-claras-landing
# → http://localhost:8080
```

O con compose:

```bash
docker compose up --build
```

Healthcheck: `curl http://localhost:8080/healthz` → `ok`.

## 2. Subir el código a un repo Git

Dokploy se integra mejor con Git. Empujá el proyecto a GitHub, GitLab o un Gitea propio:

```bash
git init
git add .
git commit -m "feat: landing inicial"
git remote add origin git@github.com:tu-user/expensas-claras-landing.git
git push -u origin main
```

## 3. Crear la aplicación en Dokploy

1. En tu panel de Dokploy → **Create Application** → tipo **Application** (no Compose, no Database).
2. **Source:** *Git*. Pegá la URL del repo y elegí la rama `main`.
   - Si el repo es privado, configurá la SSH key o el GitHub App de Dokploy.
3. **Build Type:** **Dockerfile**. Path: `./Dockerfile` (default). Context: `./`.
4. **Port:** `80` (lo que expone nginx adentro del contenedor).
5. **Domain:** agregá tu dominio, p.ej. `expensasclaras.app`. Activá HTTPS — Dokploy provisiona el certificado con Let's Encrypt automáticamente vía Traefik.
6. **Health Check Path:** `/healthz`. Method `GET`. Status esperado `200`.
7. **Restart Policy:** `unless-stopped`.
8. *(Opcional)* **Resources:** 0.25 CPU / 128 MB RAM alcanzan de sobra para una landing estática.

Click **Deploy**. Dokploy hace `git pull`, `docker build` con tu Dockerfile, levanta el contenedor y lo enchufa a Traefik.

## 4. Auto-deploy en cada push

En la pestaña **Deployments** → activá **Auto Deploy**. Cada push a `main` redeploya. Dokploy expone un webhook de GitHub que se configura solo si conectaste el GitHub App.

## 5. Apuntar el dominio

En tu DNS, creá un registro **A** apuntando `expensasclaras.app` a la IP de tu servidor Dokploy. Si querés `www.expensasclaras.app` también, agregá un **CNAME** a `expensasclaras.app`. En Dokploy, agregá el segundo dominio en la pestaña **Domains** y hacé que redirija al canonical.

## 6. Variables de entorno

Esta landing es 100% estática y **no necesita variables**. Si más adelante agregás un formulario que pega contra una API, definí las URLs en Dokploy → **Environment** y leélas desde el JSX inyectando un `<script>` con la config en el Dockerfile (`envsubst`) o desde el HTML.

## 7. Logs y rollback

- **Logs:** pestaña *Logs* en la app de Dokploy → ves el stdout de nginx (access + error).
- **Rollback:** pestaña *Deployments* → click en el deploy anterior → *Redeploy*.
- **SSH al contenedor:** `docker exec -it <container> sh` desde el server, o usá el *Terminal* embebido de Dokploy.

## 8. Cambios después del deploy

Editás el HTML/JSX → commit → push → Dokploy redeploya solo (si Auto Deploy está activo) o tocás *Deploy* manualmente. La imagen se reconstruye en ~10 segundos porque la capa base de nginx ya está cacheada.

## 9. Costos

Una VM de 1 vCPU / 1 GB RAM corre Dokploy + esta landing + cinco más sin despeinarse. Hetzner CX11 (~€4/mes) o cualquier proveedor equivalente.

---

## Troubleshooting rápido

| Síntoma | Causa probable | Fix |
|---|---|---|
| `502 Bad Gateway` | Container no levantó | Ver logs, normalmente puerto mal configurado en Dokploy (debe ser `80`) |
| Cambios no aparecen | Cache del browser | Hard reload (Cmd+Shift+R). El header de nginx ya manda `must-revalidate` para HTML/JSX |
| Cert SSL no se emite | DNS aún no propaga, o puerto 80 cerrado en el host | `dig expensasclaras.app` y `sudo ufw status` en el server |
| Build falla en Dokploy | `.dockerignore` excluye un archivo necesario | Revisar la lista — actualmente excluye `uploads/`, `scraps/`, docs |

## Imagen final

- Base: `nginx:1.27-alpine` (~22 MB)
- Sitio: ~80 KB
- **Total:** ~50 MB
