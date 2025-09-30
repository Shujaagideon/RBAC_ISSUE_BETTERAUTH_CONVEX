/* eslint-disable react/no-unescaped-entities */
"use client";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import Link from "next/link";
import { InstanceCard } from "../../components/InstanceCard";
import { InstanceCreator } from "../../components/InstanceCreator";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "../../../lib/auth-client";

export default function DashboardPage() {
  const { data: activeOrg } = authClient.useActiveOrganization();

  // UPDATED: Call the new, correctly scoped query `listByOrg`.
  // The query will be skipped automatically by Convex if activeOrg is null/undefined.
  const instances = useQuery(
    api.db.instances.listByOrg,
    activeOrg ? { organizationId: activeOrg.id } : "skip"
  );

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between pb-4 border-b">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Instances</h1>
          <p className="text-muted-foreground">
            Manage your connected WhatsApp instances.
          </p>
        </div>
        <InstanceCreator />
      </header>

      <div className="flex-1 py-6 overflow-y-auto">
        {instances === undefined ? (
          // Loading state
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-[320px] rounded-xl" />
            ))}
          </div>
        ) : instances.length === 0 ? (
          // Empty state
          <div className="text-center py-16 border-2 border-dashed rounded-lg mt-8">
            <h3 className="text-xl font-semibold">No Instances Found</h3>
            <p className="text-muted-foreground mt-2">
              Click "Add New Instance" to get started.
            </p>
          </div>
        ) : (
          // List of instances
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {instances.map((instance) => {
              // UPDATED: Logic to determine if the card is clickable
              const isClickable = instance.status === "connected";
              const CardComponent = <InstanceCard instance={instance} />;

              return isClickable ? (
                <Link href={`/dashboard/instance/${instance._id}`}  key={instance._id}>
                  {CardComponent}
                </Link>
              ) : (
                <div key={instance._id}>{CardComponent}</div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}