import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, hashPassword } from "@/lib/auth";
import { apiError, created, handleApiError, ok } from "@/lib/api-response";
import { createUserSchema } from "@/lib/validators/auth";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const q = request.nextUrl.searchParams.get("q")?.trim() || "";
    const isActiveParam = request.nextUrl.searchParams.get("isActive");

    const where = {
      ...(q
        ? {
            OR: [
              { namaLengkap: { contains: q, mode: "insensitive" as const } },
              { username: { contains: q, mode: "insensitive" as const } },
              { email: { contains: q, mode: "insensitive" as const } },
              { nip: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {}),
      ...(isActiveParam === "true"
        ? { isActive: true }
        : isActiveParam === "false"
        ? { isActive: false }
        : {}),
    };

    const users = await prisma.user.findMany({
      where,
      orderBy: [{ isActive: "desc" }, { namaLengkap: "asc" }],
      select: {
        id: true,
        username: true,
        email: true,
        namaLengkap: true,
        nip: true,
        noTelp: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return ok(users);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const body = await request.json();
    const parsed = createUserSchema.parse(body);

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email: parsed.email }, { username: parsed.username }],
      },
      select: { email: true, username: true },
    });

    if (existing) {
      const conflictField =
        existing.email === parsed.email ? "Email" : "Username";
      return apiError(
        409,
        "DUPLICATE_USER",
        `${conflictField} sudah digunakan oleh akun lain.`
      );
    }

    const passwordHash = await hashPassword(parsed.password);

    const user = await prisma.user.create({
      data: {
        username: parsed.username,
        email: parsed.email,
        namaLengkap: parsed.namaLengkap,
        nip: parsed.nip,
        noTelp: parsed.noTelp,
        passwordHash,
        isActive: true,
      },
      select: {
        id: true,
        username: true,
        email: true,
        namaLengkap: true,
        nip: true,
        noTelp: true,
        isActive: true,
        createdAt: true,
      },
    });

    return created(user);
  } catch (error) {
    return handleApiError(error);
  }
}
