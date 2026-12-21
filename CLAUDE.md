# CLAUDE.md — Total Moda (raíz del repositorio)

Monorepo con `backend/` (microservicios Spring Boot) y `frontend/` (React + Vite).
Cada carpeta tiene su propio `CLAUDE.md` con los detalles técnicos; este archivo define las reglas comunes.

## Flujo de trabajo con Git (obligatorio)

### Ramas
| Rama | Propósito | Quién escribe |
|------|-----------|---------------|
| `main` | Producción. Solo recibe merges desde `dev`. | Solo vía PR `dev → main`, aprobado por el dueño |
| `dev` | Integración. Recibe los cambios terminados. | Solo vía PR `feature/* → dev`, aprobado por el dueño |
| `feature/<descripcion>` | Un cambio = una rama. Se crea desde `dev` actualizado. | Claude / desarrollador |

Prefijos permitidos para ramas de trabajo (todas parten de `dev` y vuelven a `dev`):
- `feature/` — funcionalidad nueva
- `fix/` — corrección de bug
- `chore/` — configuración, dependencias, CI, documentación interna
- `refactor/` — cambio interno sin alterar comportamiento
- `docs/` — solo documentación

Nombre en minúsculas, con guiones, corto y descriptivo: `feature/reporte-ventas-por-cajero`, `fix/stock-negativo-devolucion`.

### Reglas
1. **Nunca** hacer commit, push, merge, rebase ni force-push directamente sobre `dev` o `main`.
2. **Nunca** mergear un PR: el dueño del repositorio revisa y aprueba todos los PRs. Claude solo los abre y atiende comentarios.
3. Cada cambio vive en su propia rama creada desde `dev` actualizado (`git fetch && git switch dev && git pull --ff-only && git switch -c feature/...`). No mezclar cambios no relacionados en una misma rama.
4. Los cambios se integran siempre por PR: `feature/* → dev` y después `dev → main` (release).
5. Antes de abrir un PR: el build y los tests de lo que se tocó pasan en local (`mvn verify` en el servicio, `npm run lint && npm run build` en frontend). El CI debe quedar en verde.
6. No usar `--no-verify`, no saltarse hooks, no reescribir historia ya publicada (nada de `push --force` sobre ramas compartidas; en una rama propia, solo `--force-with-lease` si es imprescindible).
7. No versionar secretos ni configuración local: `.env`, `**/.claude/settings.local.json`, credenciales.

### Commits
- Pequeños y atómicos: un commit = un cambio lógico que compila.
- Mensaje en español, en modo imperativo o descriptivo, con el área al inicio:
  `Inventario: búsqueda por SKU o código de barras`, `sales-service: evitar doble descuento de stock`.
  Primera línea ≤ 72 caracteres; cuerpo opcional explicando el *por qué*.
- Incluir la línea `Co-Authored-By` de Claude cuando el commit lo genera Claude.

### Pull Requests
- Título corto con el mismo estilo de los commits; descripción con: qué cambia, por qué, cómo se probó, y riesgos o pasos de despliegue (migraciones, variables de entorno).
- Un PR por rama; mantenerlo enfocado. Si crece demasiado, dividir.
- Mantener la rama al día con `dev` (merge de `dev` en la rama, o rebase si la rama aún no tiene revisiones).

### Versionado y releases
- Versionado semántico `MAJOR.MINOR.PATCH` (`v1.2.0`).
- Cada PR `dev → main` es un release: al mergearse, se etiqueta `main` con el tag anotado de la versión (`git tag -a v1.2.0 -m "..."`) y se documentan los cambios en la descripción del PR / release de GitHub.
