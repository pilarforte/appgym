# Gym Log

App web (PWA) para registrar entrenos y pesos. Funciona sin conexión (datos en `localStorage`) y se sincroniza con un archivo `data.json` en un repositorio de GitHub.

## Publicar la app (GitHub Pages)
1. Crea un repositorio y sube estos archivos a la raíz.
2. Settings → Pages → `Deploy from a branch` → `main` / `(root)`.
3. Abre `https://TU-USUARIO.github.io/NOMBRE-REPO/` en Safari del iPhone → Compartir → **Añadir a pantalla de inicio**.

## Guardar los datos en GitHub
1. Crea un repositorio **privado** aparte, p. ej. `gym-data` (con un README para que no esté vacío).
2. GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate:
   - Repository access: *Only select repositories* → `gym-data`
   - Permissions → Repository → **Contents: Read and write**
3. En la app: Historial → *Sincronizar con GitHub* → `usuario/gym-data` + token → Conectar.

El token se guarda solo en ese dispositivo. Cada cambio se sube a los pocos segundos; al abrir la app se baja lo último. Varios dispositivos se fusionan por sesión (gana la última modificación).

## Notas
- Para forzar actualización de la app tras cambiar código, sube la versión `CACHE` en `sw.js`.
