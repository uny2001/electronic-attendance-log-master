import { PrismaClient, UserStatus } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

const roles = [
  { code: 'admin', name: 'Administrator' },
  { code: 'teacher', name: 'Teacher' },
  { code: 'curator', name: 'Curator' },
  { code: 'student', name: 'Student' },
  { code: 'parent', name: 'Parent' },
];

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@college.local').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'password123';
  const adminFirstName = process.env.ADMIN_FIRST_NAME ?? 'Admin';
  const adminLastName = process.env.ADMIN_LAST_NAME ?? 'User';
  const adminMiddleName = process.env.ADMIN_MIDDLE_NAME?.trim() || null;
  const adminPhone = process.env.ADMIN_PHONE?.trim() || null;

  for (const role of roles) {
    await prisma.role.upsert({
      where: { code: role.code },
      update: { name: role.name },
      create: role,
    });
  }

  const adminRole = await prisma.role.findUniqueOrThrow({
    where: { code: 'admin' },
  });

  const passwordHash = await hash(adminPassword, 10);
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      passwordHash,
      firstName: adminFirstName,
      lastName: adminLastName,
      middleName: adminMiddleName,
      phone: adminPhone,
      status: UserStatus.ACTIVE,
    },
    create: {
      email: adminEmail,
      passwordHash,
      firstName: adminFirstName,
      lastName: adminLastName,
      middleName: adminMiddleName,
      phone: adminPhone,
      status: UserStatus.ACTIVE,
    },
  });

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: admin.id,
        roleId: adminRole.id,
      },
    },
    update: {},
    create: {
      userId: admin.id,
      roleId: adminRole.id,
    },
  });

  console.log(`Admin user is ready: ${admin.email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
