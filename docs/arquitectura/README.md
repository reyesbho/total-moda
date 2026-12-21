# Diagrama de arquitectura

| Archivo | Uso |
|---|---|
| `arquitectura.png` / `arquitectura-dark.png` | Imagen (2560×1240) en tema claro y oscuro, para docs y presentaciones |
| `arquitectura.html` | Fuente: página autocontenida (logos y fuentes embebidos), funciona sin conexión |

Refleja lo que corre en `backend/docker-compose.yml` y las llamadas Feign reales (2026-12-21):
sales → product / inventory / customer, report → sales / inventory, image → Amazon S3.
Por legibilidad se agrupan algunas conexiones: el gateway enruta `/api/v1/*` a los 7 servicios
(se dibuja una flecha) y 6 servicios usan PostgreSQL, cada uno con su schema (se dibuja una).

Al agregar o quitar un servicio, o cambiar quién llama a quién, actualiza el diagrama en el mismo PR.

Generado con el skill [stack-diagram](https://github.com/caru-ini/stack-diagram).
Iconos: svgl, AWS Architecture Icons y Lucide; los logos son marcas de sus dueños.
