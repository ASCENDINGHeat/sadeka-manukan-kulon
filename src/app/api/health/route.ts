import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "sadeka-manukan-kulon",
    timestamp: new Date().toISOString(),
  });
}
