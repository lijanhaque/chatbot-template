import { cookies } from "next/headers";

export async function getUserId(): Promise<string> {
  const cookieStore = await cookies();
  const existing = cookieStore.get("anonymous_user_id")?.value;
  if (existing && /^anon_[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(existing)) return existing;

  const userId = `anon_${crypto.randomUUID()}`;
  cookieStore.set("anonymous_user_id", userId, { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  return userId;
}
