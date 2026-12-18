import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function created<T>(data: T) {
  return NextResponse.json({ data }, { status: 201 });
}

export function paginated<T>(data: T[], meta: PaginationMeta) {
  return NextResponse.json({ data, meta }, { status: 200 });
}

export function apiError(
  status: number,
  code: string,
  message: string,
  details?: Record<string, string[]>
) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
    },
    { status }
  );
}

export function parsePaginationParams(
  searchParams: URLSearchParams,
  defaultLimit = 10,
  maxLimit = 100
) {
  const rawPage = Number(searchParams.get("page") ?? "1");
  const rawLimit = Number(searchParams.get("limit") ?? String(defaultLimit));
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(Math.floor(rawLimit), maxLimit)
      : defaultLimit;
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

export function handleApiError(error: unknown) {
  if (error instanceof ZodError) {
    const details: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const key = issue.path.join(".") || "_root";
      if (!details[key]) details[key] = [];
      details[key].push(issue.message);
    }
    return apiError(400, "VALIDATION_ERROR", "Data yang dikirim tidak valid.", details);
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      const target = Array.isArray(error.meta?.target)
        ? error.meta.target.join(", ")
        : String(error.meta?.target ?? "field");
      return apiError(
        409,
        "DUPLICATE_ENTRY",
        `Data sudah terdaftar (${target}).`
      );
    }
    if (error.code === "P2003") {
      return apiError(
        409,
        "FOREIGN_KEY_CONSTRAINT",
        "Data masih terhubung dengan data lain sehingga tidak dapat diproses."
      );
    }
    if (error.code === "P2025") {
      return apiError(404, "NOT_FOUND", "Data tidak ditemukan.");
    }
  }

  console.error("[API Error]", error);
  return apiError(500, "INTERNAL_SERVER_ERROR", "Terjadi kesalahan pada server.");
}
