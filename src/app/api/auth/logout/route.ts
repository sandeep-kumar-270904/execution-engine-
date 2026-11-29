import { SESSION_COOKIE_NAME } from "@/server/auth/context";
import { ok } from "@/server/http/response";

export async function POST() {
  const res = ok({ loggedOut: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
