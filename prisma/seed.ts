import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function requiredSeedPassword(envName: string) {
  const value = process.env[envName]?.trim();
  if (!value) {
    throw new Error(`Falta ${envName}. Definila antes de ejecutar prisma db seed.`);
  }
  if (value.length < 12) {
    throw new Error(`${envName} debe tener al menos 12 caracteres.`);
  }
  return value;
}

async function main() {
  const superAdminEmail =
    process.env.SEED_SUPER_ADMIN_EMAIL?.trim() ||
    process.env.SUPER_ADMIN_EMAIL?.trim() ||
    "superadmin@citalo.ar";
  const superAdminHash = await bcrypt.hash(requiredSeedPassword("SEED_SUPER_ADMIN_PASSWORD"), 10);
  const ownerHash = await bcrypt.hash(requiredSeedPassword("SEED_OWNER_PASSWORD"), 10);
  const staffHash = await bcrypt.hash(requiredSeedPassword("SEED_STAFF_PASSWORD"), 10);
  const userHash = await bcrypt.hash(requiredSeedPassword("SEED_USER_PASSWORD"), 10);

  // ── Super Admin (dueño de la plataforma) ──
  let superAdmin = await prisma.user.upsert({
    where: { email: superAdminEmail },
    update: { password: superAdminHash },
    create: {
      email: superAdminEmail,
      name: "Super Admin",
      password: superAdminHash,
      role: "SUPER_ADMIN",
      timezone: "America/Argentina/Buenos_Aires",
    },
  });

  // ── Business Owner (dueño de un negocio demo) ──
  let owner = await prisma.user.upsert({
    where: { email: "owner@demo-negocio.com" },
    update: { password: ownerHash },
    create: {
      email: "owner@demo-negocio.com",
      name: "Demo Owner",
      password: ownerHash,
      role: "BUSINESS_OWNER",
      timezone: "America/Argentina/Buenos_Aires",
    },
  });

  // ── Business demo ──
  let business = await prisma.business.findFirst({
    where: { slug: "demo-negocio" },
  });
  if (!business) {
    business = await prisma.business.create({
      data: {
        name: "Demo Negocio",
        slug: "demo-negocio",
        description: "Negocio de prueba para Citalo",
        status: "ACTIVE",
        plan: "FREE",
        ownerId: owner.id,
      },
    });
  }

  // ── BusinessStaff: owner como OWNER del negocio ──
  let ownerStaff = await prisma.businessStaff.findFirst({
    where: { businessId: business.id, userId: owner.id },
  });
  if (!ownerStaff) {
    ownerStaff = await prisma.businessStaff.create({
      data: {
        businessId: business.id,
        userId: owner.id,
        role: "OWNER",
      },
    });
  }

  // ── Staff demo ──
  let staffUser = await prisma.user.upsert({
    where: { email: "staff@demo-negocio.com" },
    update: { password: staffHash },
    create: {
      email: "staff@demo-negocio.com",
      name: "Demo Staff",
      password: staffHash,
      role: "STAFF",
      timezone: "America/Argentina/Buenos_Aires",
    },
  });

  let staffMember = await prisma.businessStaff.findFirst({
    where: { businessId: business.id, userId: staffUser.id },
  });
  if (!staffMember) {
    staffMember = await prisma.businessStaff.create({
      data: {
        businessId: business.id,
        userId: staffUser.id,
        role: "STAFF",
      },
    });
  }

  // ── Servicios del negocio ──
  const existingServices = await prisma.service.count({
    where: { businessId: business.id },
  });
  if (existingServices === 0) {
    await prisma.service.createMany({
      data: [
        {
          name: "Consulta general",
          description: "Consulta general de 60 minutos.",
          durationMinutes: 60,
          priceCents: 5000,
          currency: "ARS",
          businessId: business.id,
        },
        {
          name: "Consulta especializada",
          description: "Consulta especializada de 90 minutos.",
          durationMinutes: 90,
          priceCents: 8000,
          currency: "ARS",
          businessId: business.id,
        },
      ],
    });
  }

  // ── Disponibilidad del owner (lunes a viernes) ──
  const existingAvail = await prisma.availability.count({
    where: { staffId: ownerStaff.id },
  });
  if (existingAvail === 0) {
    for (let day = 1; day <= 5; day++) {
      await prisma.availability.create({
        data: {
          businessId: business.id,
          staffId: ownerStaff.id,
          dayOfWeek: day,
          startTime: "09:00",
          endTime: "18:00",
          isRecurring: true,
          isActive: true,
        },
      });
    }
  }

  // ── Usuario demo cliente ──
  await prisma.user.upsert({
    where: { email: "usuario@citalo.ar" },
    update: { password: userHash },
    create: {
      email: "usuario@citalo.ar",
      name: "Usuario Demo",
      password: userHash,
      role: "USER",
    },
  });

  console.log("Seed OK");
  console.log("─────────────────────────────────────");
  console.log(`Super Admin:  ${superAdminEmail} / SEED_SUPER_ADMIN_PASSWORD`);
  console.log("Owner:        owner@demo-negocio.com  / SEED_OWNER_PASSWORD");
  console.log("Staff:        staff@demo-negocio.com  / SEED_STAFF_PASSWORD");
  console.log("Cliente demo: usuario@citalo.ar    / SEED_USER_PASSWORD");
  console.log("─────────────────────────────────────");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });

