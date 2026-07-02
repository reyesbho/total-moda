# Total Moda — Definición del Proyecto

## Objetivo
Sistema de gestión para tienda de ropa física con catálogo público online. Permite controlar inventario, registrar ventas, gestionar productos y generar reportes exportables a Excel.

---

## Módulos del sistema

| # | Módulo | Descripción |
|---|--------|-------------|
| 1 | **Auth** | Login, roles, sesiones con JWT |
| 2 | **Productos** | Catálogo con categorías, subcategorías y variantes (talla + color) |
| 3 | **Inventario** | Stock por variante, registro de entradas |
| 4 | **Ventas (POS)** | Ticket de venta, efectivo/transferencia, descuentos, promociones, escaneo de código de barras |
| 5 | **Devoluciones** | Registro de cambios y devoluciones, ajuste de stock |
| 6 | **Catálogo online** | Vista pública de productos (solo lectura, sin pedidos) |
| 7 | **Reportes** | Top ventas, ventas por periodo, stock — exporta Excel |
| 8 | **Imágenes** | Subida de archivos a S3 y asociación a productos/variantes/marcas |

---

## Roles

| Rol | Acceso |
|-----|--------|
| **Admin** | Todo: productos, inventario, ventas, devoluciones, descuentos, reportes, usuarios |
| **Cajero** | Registrar ventas, devoluciones, consultar stock, aplicar descuentos |

---

## Clasificación de productos

```
Categoría
  └─ Subcategoría
       └─ Producto
            └─ Variante (Talla + Color) → SKU + Código de barras (opcional) + Stock propio
```

Atributos del producto: nombre, descripción, precio base, imágenes, categoría, subcategoría, marca (opcional), activo/inactivo.

Cada variante puede tener un código de barras (EAN-13, UPC-A u otro) para escaneo físico en el POS. Es opcional y único; product-service expone un generador de EAN-13 aleatorio bajo demanda.

Descuentos: por producto, por categoría, o global — con fecha de vigencia.

---

## Arquitectura de Microservicios

```
┌─────────────────────────────────────────┐
│        Frontend (React + Vite)          │
│  Panel Admin/Cajero  │  Catálogo Público│
└──────────────┬──────────────────────────┘
               │ HTTP/REST
        ┌──────┴──────┐
        │ API Gateway │  (Spring Cloud Gateway)
        └──────┬──────┘
               │
    ┌──────────┼──────────────────┬──────────────┐
    │          │                  │              │
┌───┴───┐ ┌───┴──────┐    ┌──────┴──────┐  ┌─────┴─────┐
│ Auth  │ │ Product  │    │  Inventory  │  │   Image   │
│Service│ │ Service  │    │   Service   │  │  Service  │──── AWS S3
└───┬───┘ └───┬──────┘    └──────┬──────┘  └─────┬─────┘
    │         │                  │               │
┌───┴──────┐  │           ┌──────┴──────┐         │
│  Sales   │  │           │   Report    │         │
│ Service  │  │           │   Service   │         │
└───┬──────┘  │           └──────┬──────┘         │
    │         │                  │                │
    └─────────┴──────────────────┴────────────────┘
                    │
         ┌──────────┴──────────┐
         │     PostgreSQL      │
         │  auth | products    │
         │  inventory | sales  │
         │  images             │
         └─────────────────────┘
```

### Stack tecnológico

| Componente | Tecnología |
|------------|------------|
| Microservicios | Spring Boot 3 + Java 21 |
| Gateway | Spring Cloud Gateway |
| Auth | Spring Security + JWT |
| Base de datos | PostgreSQL (única instancia, schemas por servicio) |
| Comunicación interna | REST (OpenFeign) |
| Frontend | React + Vite + Node |
| Reportes Excel | Apache POI (en Report Service) |
| Catálogo público | React (rutas públicas, sin auth) |
| Almacenamiento de imágenes | AWS S3 (en Image Service) |

### Schemas de base de datos

```
PostgreSQL (una sola instancia)
  ├── schema: auth        → usuarios, roles, sesiones
  ├── schema: products    → categorías, productos, variantes
  ├── schema: inventory   → stock, entradas
  ├── schema: sales       → ventas, tickets, devoluciones, descuentos
  └── schema: images      → metadatos de imágenes subidas a S3
```

---

## Pagos

- Efectivo
- Transferencia bancaria

---

## Reportes (exportables a Excel)

- Productos más vendidos (general)
- Ventas por rango de fechas
- Stock actual por variante

---

## Decisiones tomadas

- Base de datos única PostgreSQL con un schema por microservicio
- Catálogo online solo lectura (sin pedidos online)
- Sin módulo de proveedores (solo entradas de inventario)
- Sin requisitos fiscales por ahora (tickets de venta simples)
- Dos roles únicamente: Admin y Cajero
