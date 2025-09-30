"use client";

import * as React from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";
import SignIn from "../SignIn/page";
import { FancyLoader } from "@/components/LoadingIndicator";
import { toast, Toaster } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { authClient } from "../../../lib/auth-client";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User } from "lucide-react";

type Org = {
  id: string;
  name: string;
  slug?: string | null;
  metadata?: Record<string, unknown>;
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [currentOrgId, setCurrentOrgId] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [orgs, setOrgs] = React.useState<Org[]>([]);

  const {
    data: activeOrg,
    isPending,
    error: orgErr,
  } = authClient.useActiveOrganization();
  const { data: allOrg } = authClient.useListOrganizations();

  // keep orgs list in local state
  React.useEffect(() => {
    setOrgs(allOrg ?? []);
  }, [allOrg]);

  // when there is no active org but we have orgs, set the first as active (on initial load)
  React.useEffect(() => {
    if (!isPending && !activeOrg && allOrg?.length) {
      (async () => {
        try {
          setLoading(true);
          await authClient.organization.setActive({
            organizationId: allOrg[0].id,
          });
          // after setActive, the useActiveOrganization hook should update — but keep local state too
          setCurrentOrgId(allOrg[0].id);
        } catch (e: unknown) {
          toast.error(
            e instanceof Error ? e.message : "Failed to set active organization"
          );
        } finally {
          setLoading(false);
        }
      })();
    }
  }, [isPending, activeOrg?.id, allOrg]);

  // whenever the active organization updates from the auth client, mirror it locally
  React.useEffect(() => {
    if (activeOrg?.id) {
      setCurrentOrgId(activeOrg.id);
    }
  }, [activeOrg?.id]);

  async function handleSwitchOrg(id: string) {
    if (id === currentOrgId) return;
    setLoading(true);
    try {
      // Must call the Better Auth client to set the active organization for the session
      await authClient.organization.setActive({ organizationId: id });
      // update local UI state (useActiveOrganization hook should also reflect this)
      setCurrentOrgId(id);
      toast.success("Switched organization");
    } catch (e: unknown) {
      // common cause: 403 if user is not a member of the org
      toast.error(
        e instanceof Error ? e.message : "Failed to switch organization"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <AuthLoading>
        <FancyLoader
          variant="ring"
          size="lg"
          label="Loading dashboard"
          fullscreen
        />
      </AuthLoading>
      <Authenticated>
        <SidebarProvider className="">
          <div className="flex min-h-svh max-h-svh max-w-svw w-full bg-noise">
            <AppSidebar className="" />

            <div className="flex-1 w-fit h-screen overflow-hidden">
              {/* Top bar */}
              <header className="sticky top-0 z-10 flex justify-between h-12 items-center gap-2 px-3 backdrop-blur bg-noise">
                <SidebarTrigger className="-ml-1" />
                <div className="text-sm text-muted-foreground">
                  Press Cmd+B / Ctrl+B to toggle
                </div>
                <div className="flex flex-wrap items-center justify-self-end gap-2 mr-5">
                  <Select
                    value={currentOrgId ?? undefined}
                    onValueChange={(v) => handleSwitchOrg(v)}
                    disabled={loading}
                  >
                    <SelectTrigger className="w-64">
                      <SelectValue placeholder="Select organization" />
                    </SelectTrigger>
                    <SelectContent>
                      {orgs.map((o) => (
                        <SelectItem key={o.id} value={o.id}>
                          {o.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Avatar className="w-8 h-8 border  border-neutral-200 ml-2">
                        <AvatarImage
                          src=""
                          alt=""
                        />
                        <AvatarFallback>
                          <User className="h-4 w-4"/>
                        </AvatarFallback>
                      </Avatar>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56" align="start">
                      <DropdownMenuLabel>My Account</DropdownMenuLabel>
                      <DropdownMenuItem>
                        Profile
                        <DropdownMenuShortcut>⇧⌘P</DropdownMenuShortcut>
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        Billing
                        <DropdownMenuShortcut>⌘B</DropdownMenuShortcut>
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        Settings
                        <DropdownMenuShortcut>⌘S</DropdownMenuShortcut>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => authClient.signOut()}>
                        Log out
                        <DropdownMenuShortcut>⇧⌘Q</DropdownMenuShortcut>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </header>
              <main className="p-4 bg-background rounded-l-xl w-full h-[90%] bg-noise">
                {children}
              </main>
            </div>
            <Toaster />
          </div>
        </SidebarProvider>
      </Authenticated>
      <Unauthenticated>
        <SignIn />
      </Unauthenticated>
    </>
  );
}
