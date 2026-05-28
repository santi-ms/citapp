# 📅 App Reservas - Sistema de Gestión de Turnos

Aplicación web completa para gestión de turnos y reservas, ideal para profesionales y negocios de servicios (médicos, peluquerías, psicólogos, estudios, etc.).

**Stack Tecnológico:** Next.js 14, TypeScript, Prisma, PostgreSQL, Tailwind CSS, NextAuth.js, Resend

---

## ✨ Funcionalidades

### Para Clientes
- ✅ Registro e inicio de sesión
- ✅ Ver disponibilidad en calendario visual
- ✅ Reservar turnos online
- ✅ Cancelar reservas
- ✅ Historial de reservas
- ✅ Notificaciones por email (confirmación, cancelación)

### Para Profesionales/Admin
- ✅ Dashboard con métricas del día
- ✅ Gestión completa de servicios (CRUD)
- ✅ Gestión de disponibilidad horaria (recurrente y fechas específicas)
- ✅ Calendario interactivo estilo Google Calendar
- ✅ Cambiar estado de reservas (confirmar, rechazar, cancelar)
- ✅ Vista de todos los turnos del día/semana/mes
- ✅ Sistema de notificaciones por email

---

## 🚀 Instalación y Configuración

### Requisitos Previos
- **Node.js** 18 o superior
- **PostgreSQL** (local o servicio en la nube: Supabase, Neon, Railway, etc.)
- **Cuenta Resend** (opcional, para envío real de emails - gratis hasta 3000 emails/mes)

### 1. Clonar e instalar dependencias

```bash
npm install
```

### 2. Configurar variables de entorno

Copiar el archivo de ejemplo y editarlo:

```bash
cp .env.example .env.local
```

Editar `.env.local` con tus valores:

```env
# Base de datos PostgreSQL
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"

# NextAuth (generar secret con: npx auth secret)
AUTH_SECRET="tu-secret-generado-aqui"
NEXTAUTH_URL="http://localhost:3000"

# Resend (opcional en desarrollo - si no está, los emails se simulan en consola)
RESEND_API_KEY="re_xxxxxxxxxxxxxxxxxxxxxxxxxx"
RESEND_FROM_EMAIL="onboarding@resend.dev"
```

**Generar AUTH_SECRET:**
```bash
npx auth secret
```

**Obtener RESEND_API_KEY (opcional):**
1. Crear cuenta gratuita en [https://resend.com](https://resend.com)
2. Ir a API Keys y crear una nueva
3. Copiar la key al `.env.local`

### 3. Crear base de datos y ejecutar migraciones

```bash
npx prisma migrate dev --name init
```

### 4. Cargar datos de ejemplo (seed)

Antes de ejecutar el seed, definí las contraseñas por variables de entorno para no guardar credenciales en el repositorio:

```powershell
$env:SEED_SUPER_ADMIN_PASSWORD="tu-password-seguro"
$env:SEED_OWNER_PASSWORD="tu-password-owner-demo"
$env:SEED_STAFF_PASSWORD="tu-password-staff-demo"
$env:SEED_USER_PASSWORD="tu-password-cliente-demo"
```

```bash
npx prisma db seed
```

Esto creará:
- **Admin:** superadmin@reservly.com
- **Cliente:** usuario@reservly.com
- **3 servicios** de ejemplo
- **Disponibilidad** de lunes a viernes 9:00-17:00

### 5. Iniciar servidor de desarrollo

```bash
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000)

---

## 🗺️ Rutas Principales

### Rutas Públicas
- `/` — Landing page con enlaces a login/registro
- `/login` — Inicio de sesión
- `/registro` — Registro de nuevos usuarios

### Rutas de Usuario (requieren autenticación)
- `/dashboard` — Mis reservas (próximas e historial)
- `/reservar` — Reservar nuevo turno

### Rutas de Admin (solo rol ADMIN)
- `/admin/dashboard` — Dashboard con métricas, calendario semanal, turnos del día
- `/admin/services` — Gestión de servicios (crear, editar, eliminar)
- `/admin/availability` — Gestión de disponibilidad horaria
- `/admin/calendar` — Calendario interactivo con todas las reservas

---

## 🔐 Usuarios de Prueba

Después de ejecutar el seed, puedes iniciar sesión con:

**Administrador:**
- Email: `superadmin@reservly.com`
- Password: valor de `SEED_SUPER_ADMIN_PASSWORD`
- Acceso completo al panel de administración

**Cliente:**
- Email: `usuario@reservly.com`
- Password: valor de `SEED_USER_PASSWORD`
- Puede reservar y cancelar turnos

---

## 📦 Scripts Disponibles

| Script | Descripción |
|--------|-------------|
| `npm run dev` | Inicia servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run start` | Ejecuta build de producción |
| `npm run prisma:generate` | Regenera el cliente de Prisma |
| `npm run prisma:migrate` | Ejecuta migraciones en desarrollo |

---

## 📧 Sistema de Emails

La aplicación envía emails automáticos en los siguientes casos:

- ✉️ **Confirmación de reserva** (al crear una nueva reserva)
- ✉️ **Cancelación de reserva** (cuando se cancela un turno)
- ✉️ **Recordatorio** (24hs antes del turno - requiere cron job)

**Modo Desarrollo (sin Resend):**
Si no configuras `RESEND_API_KEY`, los emails se simulan y se muestran en la consola del servidor.

**Modo Producción:**
Configura tu API Key de Resend y los emails se enviarán automáticamente.

---

## 🚀 Deploy en Vercel

### 1. Preparar base de datos en producción

Usa un servicio de PostgreSQL como:
- [Supabase](https://supabase.com) (recomendado, gratis)
- [Neon](https://neon.tech) (serverless PostgreSQL)
- [Railway](https://railway.app)

### 2. Deploy en Vercel

```bash
# Instalar Vercel CLI (opcional)
npm i -g vercel

# Deploy
vercel
```

### 3. Configurar variables de entorno en Vercel

En el dashboard de Vercel, agregar:

```
DATABASE_URL=postgresql://...
AUTH_SECRET=tu-secret
NEXTAUTH_URL=https://tu-dominio.vercel.app
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL=tu-email@dominio.com
```

### 4. Ejecutar migraciones en producción

```bash
npx prisma migrate deploy
```

---

## 📚 Tecnologías Utilizadas

- **[Next.js 14](https://nextjs.org)** - Framework React con App Router
- **[TypeScript](https://www.typescriptlang.org)** - Type safety
- **[Prisma](https://www.prisma.io)** - ORM para PostgreSQL
- **[NextAuth.js](https://next-auth.js.org)** - Autenticación con roles
- **[Tailwind CSS](https://tailwindcss.com)** - Estilos utility-first
- **[Resend](https://resend.com)** - Envío de emails transaccionales
- **[React Big Calendar](https://github.com/jquense/react-big-calendar)** - Calendario interactivo
- **[Zod](https://zod.dev)** - Validación de schemas

---

## 🗂️ Estructura del Proyecto

```
app-reservas/
├── app/                      # Next.js App Router
│   ├── (auth)/              # Rutas de autenticación
│   │   ├── login/
│   │   └── registro/
│   ├── (client)/            # Rutas de cliente
│   │   ├── dashboard/
│   │   └── reservar/
│   ├── admin/               # Rutas de admin
│   │   ├── dashboard/
│   │   ├── services/
│   │   ├── availability/
│   │   └── calendar/
│   └── api/                 # API Routes
│       ├── auth/
│       ├── bookings/
│       ├── services/
│       └── availability/
├── components/              # Componentes React
│   ├── ui/                  # Componentes base (Button, Modal, Input...)
│   ├── layout/              # Layouts (MainShell)
│   ├── booking/             # Componentes de reservas
│   └── dashboard/           # Componentes de dashboard
├── lib/                     # Lógica de negocio
│   ├── prisma.ts
│   ├── availability.ts
│   ├── bookingActions.ts
│   ├── email/
│   │   ├── resend.ts
│   │   └── templates.ts
│   └── validation/          # Schemas Zod
├── prisma/
│   ├── schema.prisma        # Modelos de base de datos
│   └── seed.ts              # Datos de ejemplo
└── styles/
    └── globals.css
```

---

## 📖 Documentación Adicional

Para el plan completo del proyecto y el log de cambios, ver: **[PLAN_PROYECTO_APP_RESERVAS.txt](./PLAN_PROYECTO_APP_RESERVAS.txt)**

---

## 🤝 Soporte

Si encuentras algún problema:

1. Verifica que tengas todas las variables de entorno configuradas
2. Asegúrate de haber ejecutado las migraciones y el seed
3. Revisa la consola del navegador y del servidor para errores

---

## 📝 Licencia

Este proyecto fue desarrollado como una solución completa de gestión de turnos y reservas.

---

**¡Tu aplicación está lista para vender! 🎉**
