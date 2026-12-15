# Instalar Codex

De una base de datos vacía al primer administrador, en un clúster de Rancher con un servidor PostgreSQL 16 ya instalado. Sigue los pasos en orden. Salvo que se indique otra cosa, los comandos se ejecutan desde la raíz del repositorio.

Los ejemplos usan `codex.example.org` y `db.example.org`: cámbialos por tus valores. Codex no arranca si encuentra alguno de ellos en sus ajustes.

## 1. Antes de empezar

Necesitas:

- Un clúster gestionado con Rancher, con un controlador de Ingress, y su _kubeconfig_: en Rancher, abre el clúster y pulsa **Download KubeConfig**.
- Un servidor PostgreSQL 16 y una cuenta de administrador en él.
- Un nombre de dominio que apunte al clúster y su certificado HTTPS, o cert-manager en el clúster.
- Un servicio de correo: uno propio que acepte las peticiones de Codex o un servidor SMTP (paso 4).
- Permiso de administración en el repositorio, para configurar la publicación (paso 6).
- En tu equipo: `git`, `kubectl`, [mise](https://mise.jdx.dev) y las herramientas de PostgreSQL (`psql`, `pg_dump` y `pg_restore`) en la versión 16, la del servidor. Las posteriores no sirven para restaurar: usan opciones que PostgreSQL 16 rechaza.

Clona el repositorio e instala las herramientas. `pnpm install` activa también la comprobación que impide confirmar claves o valores sin cifrar.

```bash
git clone https://github.com/aulasoftwarelibre/codex.git
cd codex
mise trust
mise install
mise exec -- pnpm install
```

Comprueba que `kubectl` llega al clúster:

```bash
kubectl get nodes
```

## 2. Crear la base de datos

Es lo único que se crea a mano. Genera una contraseña sin caracteres especiales:

```bash
openssl rand -hex 24
```

Entra como administrador de PostgreSQL:

```bash
psql -h db.example.org -U postgres
```

Y ejecuta lo siguiente. `\password` pide la contraseña que acabas de generar:

```sql
CREATE ROLE codex LOGIN;
\password codex
CREATE DATABASE codex OWNER codex ENCODING 'UTF8' TEMPLATE template0;
REVOKE ALL ON DATABASE codex FROM PUBLIC;
```

Sal con `\q`. Codex crea las tablas al arrancar. Le basta con ser dueño de su base de datos: no le des permisos de superusuario.

## 3. Comprobar que el clúster llega a la base de datos

Pide la contraseña de `codex` y debe responder `1`:

```bash
kubectl run prueba-db --rm -it --restart=Never --image=postgres:16-alpine -- \
  sh -c 'sleep 3; psql -h db.example.org -U codex -d codex -c "SELECT 1"'
```

Si no conecta, revisa el cortafuegos, `listen_addresses` en `postgresql.conf` y que `pg_hba.conf` acepte al usuario `codex` desde la red del clúster.

## 4. Crear los ajustes

Todos los ajustes están en `deploy/.env.production`, cifrados. Solo se abren con la clave de `deploy/.env.keys`, que nunca va al repositorio. Créalos:

```bash
mise run settings:create
```

Este comando genera `BETTER_AUTH_SECRET` y `MAILER_SECRET`. El resto se escribe uno a uno. Si omites el valor, el comando lo pide sin mostrarlo y no queda en el historial de la terminal. Hazlo así con los que lleven contraseña:

```bash
mise run settings:set DATABASE_URL
```

Su valor es `postgres://codex:CONTRASEÑA@db.example.org:5432/codex`. Si la contraseña tiene caracteres especiales, codifícalos (`@` es `%40`).

```bash
mise run settings:set BETTER_AUTH_URL https://codex.example.org
mise run settings:set ADMIN_EMAILS persona@example.org
mise run settings:set WEBMAIL_URL https://webmail.example.org
```

`ADMIN_EMAILS` decide quién es el primer administrador: cada correo de la lista, separada por comas, recibe ese papel al iniciar sesión. El formulario de acceso solo admite direcciones `@uco.es`.

La explicación de cada variable está en [`deploy/.env.production.example`](../deploy/.env.production.example).

### El correo

Codex envía una petición a `MAILER_URL` por cada enlace de acceso. Elige una de estas dos formas.

**Con un servicio de correo externo.** Escribe su dirección y la contraseña que espera:

```bash
mise run settings:set MAILER_URL https://correo.example.org/enviar
mise run settings:set MAILER_SECRET
```

Codex le envía exactamente esto:

```http
POST /enviar HTTP/1.1
Host: correo.example.org
Authorization: Bearer <MAILER_SECRET>
Content-Type: application/json

{"identifier":"persona@uco.es","url":"https://codex.example.org/api/auth/magic-link/verify?token=…&callbackURL=…"}
```

- `identifier` es el destinatario y `url`, el enlace que debe recibir sin cambios. El servicio redacta el mensaje.
- Debe responder con un código 2xx. Codex no lee el cuerpo de la respuesta ni reintenta el envío.
- El enlace caduca a los cinco minutos y sirve una sola vez, así que el envío no puede esperar.
- El servicio debe rechazar las peticiones con otra contraseña y los destinatarios a los que no quiera escribir.

`MAILER_DSN` y `MAIL_FROM` no hacen falta.

**Con el servicio de correo de Codex.** Codex redacta el mensaje y lo entrega a un servidor SMTP. Se llama a sí mismo, por lo que la dirección es siempre la misma. Solo escribe a direcciones `@uco.es`.

```bash
mise run settings:set MAILER_URL http://localhost:3000/api/mailer
mise run settings:set MAIL_FROM codex@example.org
mise run settings:set MAILER_DSN
```

El valor de `MAILER_DSN` es `smtp://USUARIO:CONTRASEÑA@smtp.example.org:587`. Conserva el `MAILER_SECRET` que se generó.

### Revisar los ajustes

```bash
mise run settings:names
mise run settings:show
mise run settings:check
```

El primero lista los nombres, el segundo muestra los valores descifrados y el tercero avisa de lo que falta o está sin cifrar. Continúa cuando `settings:check` no encuentre problemas.

## 5. Guardar la clave privada

Muestra la clave y guárdala en el gestor de contraseñas del club:

```bash
mise run settings:key
```

Si se pierde, los ajustes no se pueden recuperar: hay que borrar `deploy/.env.production` y repetir el paso 4.

Para administrar Codex desde otro equipo, clona el repositorio y guarda allí la clave en `deploy/.env.keys`, con esta forma:

```bash
DOTENV_PRIVATE_KEY_PRODUCTION=la-clave
```

## 6. Publicar una versión y desplegarla

### Elegir la versión, la dirección y el certificado

Se cambian en un solo lugar, al principio de [`deploy/kustomization.yaml`](../deploy/kustomization.yaml):

- `digest`: la imagen desplegada, con su versión en el comentario. La cambia el workflow que publica cada versión. Se usa el digest y no el tag porque un tag puede volver a apuntar a otra imagen.
- `/spec/rules/0/host`: el dominio, el mismo de `BETTER_AUTH_URL`.
- `/spec/tls`: el certificado. El parche lo quita porque, en el clúster del Aula, el HTTPS termina en un proxy que envía HTTP a Traefik. Si el certificado va en el clúster, cambia esa operación por esta:

```yaml
      - op: replace
        path: /spec/tls/0/hosts/0
        value: codex.example.org
```

Guarda los cambios en el repositorio:

```bash
git add deploy/.env.production deploy/kustomization.yaml
git commit -m "chore: configure production"
git push
```

### Preparar la publicación

Se hace una vez. El workflow que publica sube el `digest` a `main` sin PR, con una clave de despliegue que, junto a los administradores, es la única excepción a la protección de `main`:

1. Deja el token de los workflows en solo lectura y sin permiso para aprobar PR. Cada workflow declara lo que necesita:

   ```bash
   gh api --method PUT repos/{owner}/{repo}/actions/permissions/workflow \
     -f default_workflow_permissions=read -F can_approve_pull_request_reviews=false
   ```

2. Crea el environment `production`, abierto solo a `main`. Un workflow de otra rama no recibe sus secretos:

   ```bash
   echo '{"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}' \
     | gh api --method PUT repos/{owner}/{repo}/environments/production --input -
   gh api --method POST repos/{owner}/{repo}/environments/production/deployment-branch-policies \
     -f name=main -f type=branch
   ```

3. Crea la clave y dale permiso de escritura en el repositorio. La parte privada va al environment y se borra del equipo:

   ```bash
   ssh-keygen -t ed25519 -N "" -C "codex deploy" -f codex-deploy
   gh repo deploy-key add codex-deploy.pub --allow-write --title "Publicar versiones"
   gh secret set DEPLOY_KEY --env production < codex-deploy
   rm codex-deploy codex-deploy.pub
   ```

   No añadas otras claves de despliegue con escritura: el ruleset deja pasar a todas.

4. Protege `main` con los rulesets de [`.github/rulesets/`](../.github/rulesets/) en lugar de la protección clásica. La clásica no admite excepciones para una clave de despliegue y se aplica a la vez que los rulesets, así que hay que quitarla:

   ```bash
   gh api --method POST repos/{owner}/{repo}/rulesets --input .github/rulesets/main.json
   gh api --method POST repos/{owner}/{repo}/rulesets --input .github/rulesets/main-history.json
   gh api --method DELETE repos/{owner}/{repo}/branches/main/protection
   ```

   `main.json` exige un PR aprobado con las tres comprobaciones del CI. Se lo saltan la clave de despliegue y los administradores, que fusionan sus PR sin aprobación. `main-history.json` impide a todos borrar `main` o reescribir su historia.

   Si el ruleset ya existe, `POST` crearía otro: actualízalo.

   ```bash
   id=$(gh api repos/{owner}/{repo}/rulesets --jq '.[] | select(.name == "main") | .id')
   gh api --method PUT repos/{owner}/{repo}/rulesets/$id --input .github/rulesets/main.json
   ```

### Publicar la versión

En la pestaña **Actions**, abre **Publish a version**, pulsa **Run workflow** y elige el cambio: `patch` para correcciones, `minor` para funciones nuevas y `major` para cambios incompatibles. El workflow:

1. Toma el último commit de `main` que cambia algo fuera de `deploy/` y espera a que su CI termine. Si no pasó, se para sin publicar nada. Las pruebas no se repiten.
2. Calcula la versión a partir de la última etiqueta: de `v2.1.0`, un `minor` da `v2.2.0`.
3. Construye y firma la imagen, y crea la etiqueta y la release, con las notas generadas a partir de los PR.
4. Comprueba la firma y sube a `main` el commit `chore: deploy v2.2.0`, que cambia el `digest`. Fleet lo aplica (paso 8).

Sigue el proceso en la misma pestaña. La primera vez, comprueba en **Packages → codex → Package settings** que el paquete es público; si no lo es, el clúster no podrá descargarlo.

### Desplegar con comandos

Crea el espacio de nombres y, en él, la clave. Es el único secreto de Codex que guarda el clúster:

```bash
kubectl apply -f deploy/namespace.yaml
kubectl -n codex create secret generic codex-key \
  --from-literal=DOTENV_PRIVATE_KEY_PRODUCTION="$(mise run settings:key)" \
  --dry-run=client -o yaml | kubectl apply -f -
```

Si el certificado va en el clúster, añádelo:

```bash
kubectl -n codex create secret tls codex-tls --cert=codex.crt --key=codex.key
```

Si usas cert-manager, no crees el certificado. Añade estas líneas al parche de `deploy/kustomization.yaml`, con el nombre de tu `ClusterIssuer`:

```yaml
      - op: add
        path: /metadata/annotations
        value:
          cert-manager.io/cluster-issuer: letsencrypt
```

Despliega y espera a que termine:

```bash
kubectl apply -k deploy
kubectl -n codex rollout status deployment/codex
```

### Desplegar desde la pantalla de Rancher

1. Genera un único archivo con todo: `kubectl kustomize deploy > codex.yaml`. No contiene secretos, pero no lo añadas al repositorio.
2. En el clúster, pulsa **Import YAML**, carga `codex.yaml` e impórtalo. El despliegue esperará a la clave.
3. En **Storage → Secrets**, crea en el espacio de nombres `codex` un secreto **Opaque** llamado `codex-key`, con la clave `DOTENV_PRIVATE_KEY_PRODUCTION` y, como valor, la salida de `mise run settings:key`.
4. Si el certificado va en el clúster, crea en la misma pantalla un secreto **TLS Certificate** llamado `codex-tls`, salvo que uses cert-manager.
5. En **Workloads → Deployments**, espera a que `codex` aparezca como **Active**.

Para actualizar, repite los dos primeros pasos.

### Desplegar con Fleet

Fleet aplica la carpeta `deploy/` cada vez que cambia en `main`. Se configura una vez, después del primer despliegue con comandos, que crea `codex-key`:

```bash
kubectl apply -f - <<'EOF'
apiVersion: fleet.cattle.io/v1alpha1
kind: GitRepo
metadata:
  name: codex
  namespace: fleet-local
spec:
  repo: https://github.com/aulasoftwarelibre/codex
  branch: main
  paths:
    - deploy
EOF
```

`fleet-local` es el espacio de Fleet para el clúster donde corre Rancher; para otro clúster, usa `fleet-default` y añade `targets`. Con [`deploy/fleet.yaml`](../deploy/fleet.yaml), Fleet adopta lo que se creó con comandos y, si se borra el GitRepo, no borra el espacio de nombres ni `codex-key`.

Comprueba que aparece como `1/1`:

```bash
kubectl -n fleet-local get gitrepo codex
```

## 7. Comprobar la instalación

La dirección de salud comprueba también la base de datos. Debe responder `{"status":"ok"}`:

```bash
curl https://codex.example.org/api/health
```

Después, en el navegador:

1. Abre Codex, pulsa **Iniciar sesión** y escribe un correo de `ADMIN_EMAILS`.
2. Abre el enlace que recibes. Tiene que empezar por la dirección de `BETTER_AUTH_URL`.
3. Comprueba que el menú de usuario muestra las opciones de administración.

## 8. Mantenimiento

Con Fleet, cada cambio en `deploy/` se aplica al fundirlo en `main`, y los `kubectl apply -k deploy` de esta sección sobran.

### Actualizar

Haz una copia de seguridad (paso 9) y publica la versión (paso 6). Sin Fleet, aplica después:

```bash
kubectl apply -k deploy
kubectl -n codex rollout status deployment/codex
```

Codex no deja de responder: la versión anterior sigue atendiendo hasta que la nueva está lista, y entonces se retira. Las dos conviven unos segundos con la base de datos ya migrada, así que una migración no puede romper la versión anterior: borrar o renombrar una columna se hace en dos releases, primero dejando de usarla y después quitándola.

### Volver a la versión anterior

En **Actions**, abre **Deploy a version**, pulsa **Run workflow** y escribe la versión, por ejemplo `v2.1.0`. Busca la imagen de esa versión, comprueba que la firmó **Publish a version** desde `main` y sube a `main` el cambio de `digest`, sin construir nada. Las versiones publicadas antes de firmar las imágenes, como la `v2.1.0`, no pasan la comprobación: para volver a una de ellas, cambia el `digest` en un PR. Sin Fleet, aplica después con los dos comandos de arriba. Las migraciones no se deshacen: si la versión anterior falla con la base de datos actual, restaura la copia que hiciste antes de actualizar.

### Cambiar un ajuste

```bash
mise run settings:set ADMIN_EMAILS persona@example.org,otra@example.org
mise run settings:check
git commit -m "chore: change the production settings" deploy/.env.production
git push
kubectl apply -k deploy
kubectl -n codex rollout status deployment/codex
```

No hace falta publicar otra imagen. Codex se reinicia solo con el nuevo valor.

### Cambiar la clave

```bash
mise run settings:rotate
kubectl -n codex create secret generic codex-key \
  --from-literal=DOTENV_PRIVATE_KEY_PRODUCTION="$(mise run settings:key)" \
  --dry-run=client -o yaml | kubectl apply -f -
git commit -m "chore: change the production key" deploy/.env.production
git push
kubectl apply -k deploy
kubectl -n codex rollout status deployment/codex
```

Guarda la clave nueva como en el paso 5. La antigua sigue abriendo las versiones anteriores del archivo, que permanecen en el historial de git. Si se ha filtrado, cambia también las contraseñas que contiene: la de la base de datos, `BETTER_AUTH_SECRET`, `MAILER_SECRET` y `MAILER_DSN`.

### Ejecutar un comando con los ajustes de producción

Pon el comando detrás de `--`. Por ejemplo, para abrir la base de datos:

```bash
mise run settings:run -- sh -c 'psql "$DATABASE_URL"'
```

## 9. Copias de seguridad

Haz la copia desde un equipo que llegue a la base de datos y guárdala fuera del repositorio:

```bash
mise run settings:run -- sh -c \
  'pg_dump "$DATABASE_URL" --format=custom --no-owner --no-acl --file="$HOME/codex-$(date +%F).dump"'
```

La copia contiene datos personales: guárdala cifrada. Guarda aparte la clave privada.

Para restaurarla, para Codex:

```bash
kubectl -n codex scale deployment/codex --replicas=0
kubectl -n codex wait --for=delete pod -l app.kubernetes.io/name=codex --timeout=60s
```

Como administrador de PostgreSQL, vuelve a crear la base de datos:

```sql
DROP DATABASE codex;
CREATE DATABASE codex OWNER codex ENCODING 'UTF8' TEMPLATE template0;
REVOKE ALL ON DATABASE codex FROM PUBLIC;
```

Carga la copia, con su fecha, y arranca Codex:

```bash
mise run settings:run -- sh -c \
  'pg_restore --dbname="$DATABASE_URL" --no-owner --exit-on-error "$HOME/codex-2026-12-31.dump"'
kubectl apply -k deploy
kubectl -n codex rollout status deployment/codex
```

## 10. Si algo falla

Empieza siempre por el registro de Codex, que nombra las variables sin mostrar su contenido:

```bash
kubectl -n codex get pods
kubectl -n codex logs deployment/codex
```

| Lo que ves | Qué hacer |
|---|---|
| `Falta X` o `X conserva un valor de ejemplo` | Escribe el valor con `settings:set`, comprueba con `settings:check` y aplica. |
| `dotenvx get ha fallado` | La clave del clúster no es la del archivo. Repite el comando que crea `codex-key` y reinicia con `kubectl -n codex rollout restart deployment/codex`. |
| `P1001: Can't reach database server` | El clúster no llega a la base de datos: repite el paso 3. |
| `P1000: Authentication failed` | Usuario o contraseña incorrectos en `DATABASE_URL`. Recuerda codificar los caracteres especiales. |
| `/api/health` responde `{"status":"error"}` | Codex funciona, pero la base de datos no responde. Se recupera solo cuando vuelve. |
| El pod espera con `CreateContainerConfigError` | Falta el secreto `codex-key`: créalo como en el paso 6. |
| `ImagePullBackOff` | La imagen del `digest` no está publicada o el paquete no es público. |
| El GitRepo `codex` no llega a `1/1` | `kubectl -n fleet-local get bundles` muestra el motivo. |
| El correo no llega y el registro dice `The mailer answered …` | El servicio de `MAILER_URL` rechazó el envío. Con 401, `MAILER_SECRET` no coincide. Con 502 y el correo de Codex, el registro dice también `Mail not sent` y el motivo: revisa `MAILER_DSN` y `MAIL_FROM`. |
| El correo no llega y el registro dice `fetch failed` | Codex no llega a `MAILER_URL`. |
| El correo no llega y el registro no dice nada | El servicio lo aceptó: busca en la carpeta de correo no deseado y en el registro del servidor de correo. |
| El enlace lleva a otra dirección | Corrige `BETTER_AUTH_URL`, aplica y pide otro enlace. |
| Al enviar un formulario aparece `Invalid Server Actions request` | `BETTER_AUTH_URL` no es la dirección que se abre en el navegador. |
