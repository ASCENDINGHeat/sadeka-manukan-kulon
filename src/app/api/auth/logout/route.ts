import { buildClearSessionCookieOptions } from "@/lib/auth";
import { ok } from "@/lib/api-response";

export async function POST() {
  const response = ok({ loggedOut: true });
  response.cookies.set(buildClearSessionCookieOptions());
  return response;
}
