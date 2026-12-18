import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function pad3(n: number): string {
  return String(n).padStart(3, "0");
}

async function seedRtRw() {
  // Default master RT/RW grid for Kelurahan Manukan Kulon (RW 001–010, RT 001–008).
  // Update this list once the final official RT/RW breakdown from Kelurahan is confirmed.
  const entries: { rt: string; rw: string }[] = [];
  for (let rw = 1; rw <= 10; rw++) {
    for (let rt = 1; rt <= 8; rt++) {
      entries.push({ rt: pad3(rt), rw: pad3(rw) });
    }
  }

  const result = await prisma.rtRw.createMany({
    data: entries,
    skipDuplicates: true,
  });

  console.log(`[seed] Master RT/RW: ${result.count} inserted (${entries.length} defined).`);
}

async function seedBootstrapUser() {
  const username = (process.env.SEED_ADMIN_USERNAME || "admin.manukankulon").trim().toLowerCase();
  const email = (process.env.SEED_ADMIN_EMAIL || "admin@manukankulon.surabaya.go.id")
    .trim()
    .toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || "ChangeMe123!";
  const namaLengkap = (process.env.SEED_ADMIN_NAME || "Admin Kelurahan Manukan Kulon").trim();

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      username,
      email,
      passwordHash,
      namaLengkap,
      isActive: true,
    },
  });

  console.log(`[seed] Bootstrap user ready: ${user.username} (${user.email})`);
}

async function main() {
  await seedRtRw();
  await seedBootstrapUser();
}

main()
  .catch((error) => {
    console.error("[seed] Failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
