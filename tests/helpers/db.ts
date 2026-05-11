import { PrismaClient } from "@prisma/client";

let prismaTest: PrismaClient | null = null;

export function getTestPrisma(): PrismaClient {
  if (!prismaTest) {
    prismaTest = new PrismaClient();
  }
  return prismaTest;
}

export async function resetDb() {
  const prisma = getTestPrisma();
  // Order matters: clear children before parents.
  await prisma.$transaction([
    prisma.contactCompany.deleteMany(),
    prisma.reminder.deleteMany(),
    prisma.interaction.deleteMany(),
    prisma.contact.deleteMany(),
    prisma.company.deleteMany(),
    prisma.tag.deleteMany(),
    prisma.user.deleteMany(),
  ]);
}

export async function disconnectDb() {
  if (prismaTest) {
    await prismaTest.$disconnect();
    prismaTest = null;
  }
}
