# Citalo

Plataforma SaaS B2B de gestión de turnos para negocios de servicios (consultorios, peluquerías, estudios, profesionales independientes). Cada negocio tiene su propia página pública de reservas, un panel para administrar agenda, servicios y equipo, y recordatorios automáticos por email y WhatsApp.

## Funcionalidades

**Para los clientes del negocio**
- Página pública de reservas por negocio (`/reservar/[slug]`) con disponibilidad en tiempo real.
- Reserva como invitado o con cuenta, y gestión de sus turnos en "Mis reservas".
- Confirmaciones, cancelaciones y recordatorios por email y WhatsApp.
- Reseñas del negocio, con moderación por parte del dueño.

**Para el negocio**
- Panel con métricas, calendario interactivo y turnos del día.
- Gestión de servicios, horarios recurrentes y excepciones, clientes y reportes.
- Equipo con roles (dueño y staff).
- Asistente con IA que consulta y gestiona turnos en lenguaje natural mediante herramientas tipadas.
- Planes Free y Pro con suscripción por Mercado Pago.

**Para la plataforma**
- Panel de super admin para gestionar negocios y usuarios.
- Arquitectura multi-tenant: cada negocio aísla sus datos.

## Stack

| Área | Tecnología |
|------|------------|
| Framework | Next.js 14 (App Router) + TypeScript |
| Base de datos | PostgreSQL + Prisma ORM |
| Autenticación | Auth.js (NextAuth v5) con credenciales y Google, roles por usuario |
| Estilos | Tailwind CSS |
| Validación | Zod |
| Emails | Resend |
| WhatsApp | WAHA (API de WhatsApp autoalojada) |
| Pagos | Mercado Pago (suscripciones y webhooks) |
| IA | OpenAI (asistente con tool calling) |
| Archivos | Vercel Blob |
| Analítica | PostHog y Meta Pixel |
| Deploy | Vercel (incluye cron jobs para recordatorios) |

## Cómo correrlo en local

Requisitos: Node.js 18 o superior y una base PostgreSQL (local o en Supabase, Neon, Railway, etc.).

```bash
# 1. Instalar dependencias (también genera el cliente de Prisma)
npm install

# 2. Configurar variables de entorno
cp .env.example .env.local
# Completar al menos DATABASE_URL, DIRECT_URL, AUTH_SECRET y NEXTAUTH_URL

# 3. Aplicar las migraciones
npx prisma migrate dev

# 4. (Opcional) Cargar datos de ejemplo
#    Requiere definir las variables SEED_* del .env.example
npx prisma db seed

# 5. Levantar el servidor de desarrollo
npm run dev
```

La app queda en [http://localhost:3000](http://localhost:3000). Sin `RESEND_API_KEY`, los emails se muestran en la consola del servidor en lugar de enviarse.

Las integraciones externas (WhatsApp, Mercado Pago, OpenAI, Blob, PostHog) son opcionales para desarrollar: cada una se activa al completar sus variables en `.env.local`.

## Scripts

| Script | Descripción |
|--------|-------------|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Genera el cliente de Prisma y el build de producción |
| `npm run start` | Sirve el build de producción |
| `npm run lint` | Linter de Next.js |
| `npm run prisma:migrate` | Crea y aplica migraciones en desarrollo |
| `npm run prisma:generate` | Regenera el cliente de Prisma |

## Estructura

```
app/
├── (client)/          Rutas del cliente final
├── reservar/[slug]/   Página pública de reservas de cada negocio
├── admin/             Panel del negocio (agenda, servicios, staff, reseñas, planes)
├── super-admin/       Panel de la plataforma
└── api/               Route handlers (reservas, pagos, webhooks, cron, asistente)
components/            Componentes de UI por dominio
lib/                   Lógica de negocio: disponibilidad, reservas, zonas horarias,
                       emails, WhatsApp, Mercado Pago y herramientas del asistente
prisma/                Esquema, migraciones y seed
docs/                  Plan original del proyecto
```

## Deploy

El proyecto está pensado para Vercel:

1. Crear la base de datos PostgreSQL de producción.
2. Cargar en Vercel las variables de `.env.example`.
3. Aplicar las migraciones con `npx prisma migrate deploy`.
4. Los recordatorios diarios corren como cron de Vercel (`vercel.json`), protegidos con `CRON_SECRET`.

## Autor

Santino Martins · [github.com/santi-ms](https://github.com/santi-ms)
