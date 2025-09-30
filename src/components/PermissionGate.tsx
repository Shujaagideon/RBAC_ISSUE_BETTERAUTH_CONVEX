"use client";
import * as React from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

export function PermissionGate({ orgId, can, children }: { orgId: string; can: string; children: React.ReactNode }) {
  const ok = useQuery(api.lib.permissions.check, { organizationId: orgId, key: can });
  if (ok === undefined) return null; // loading
  if (!ok) return null;
  return <>{children}</>;
}
