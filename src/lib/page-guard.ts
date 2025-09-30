// src/lib/page-guard.ts
import { authClient } from "../../lib/auth-client";
import { api } from "../../convex/_generated/api";
import { fetchMutation } from "convex/nextjs"; // if using server-side fetch

export async function assertPagePermission(orgId: string, key: string) {
  const session = await authClient.session.get();
  if (!session?.session?.user) {
    // In app router, you can redirect
    // but this is a utility; return boolean or throw
    throw new Error("401:unauthorized");
  }
  // Call a Convex query or action that evaluates the permission
  const ok = await fetchMutation(api.lib.permissions.check, { organizationId: orgId, key });
  if (!ok) throw new Error("403:forbidden");
}
