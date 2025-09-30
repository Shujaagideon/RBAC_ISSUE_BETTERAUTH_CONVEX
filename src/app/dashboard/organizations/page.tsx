// holder/src/app/dashboard/organizations/page.tsx
"use client";

import * as React from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Building2,
  Users,
  Plus,
  Trash2,
  RefreshCw,
  ShieldCheck,
  KeyRound,
  CheckCircle2,
  Info,
} from "lucide-react";
import { FancyLoader } from "@/components/LoadingIndicator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import {
  PERM,
  PERM_TO_FEATURE,
  FEATURES_DEFAULT,
} from "../../../../convex/permissions";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useMutation, useAction } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/betterAuth/_generated/dataModel";

type OrgMember = {
  id: string;
  userId: string;
  email?: string;
  name?: string;
  role: string;
};
type RoleDefinition = {
  _id: Id<"organizationRole">;
  role: string;
  permission: Record<string, string[]>;
  organizationId: string;
};
type Team = {
  id: string;
  name: string;
  orgId: string;
};
type TeamMember = {
  id: string;
  userId: string;
  email?: string;
  role: "admin" | "member" | "viewer";
};

// Basic organization shape returned by BetterAuth APIs
type Organization = {
  id: string;
  name: string;
  slug?: string;
};

type OrgDetails = {
  members: OrgMember[];
  roles: RoleDefinition[];
  teams: Team[];
};


export default function OrganizationsPage() {
  // CONVEX HOOKS FOR DATA FETCHING
  const getOrganizations = useMutation(api.organization.organization.getOrganizations);
  const getActiveOrganization = useMutation(api.organization.organization.getActiveOrganization);
  const getOrganizationDetails = useMutation(api.organization.organization.getOrganizationDetails);

  // Initialize data states (non-null defaults)
  const [orgs, setOrgs] = React.useState<Organization[]>([]);
  const [activeOrg, setActiveOrg] = React.useState<Organization>({ id: "", name: "", slug: "" });
  const [details, setDetails] = React.useState<OrgDetails>({ members: [], roles: [], teams: [] });

  // Fetch data on component mount
  React.useEffect(() => {
    const fetchData = async () => {
      try {
        const orgsData = await getOrganizations();
        setOrgs((orgsData as Organization[]) || []);

        const activeOrgData = await getActiveOrganization();
        setActiveOrg((activeOrgData as Organization) || { id: "", name: "", slug: "" });

        if (activeOrgData && (activeOrgData as Organization).id) {
          const detailsData = await getOrganizationDetails({ organizationId: (activeOrgData as Organization).id });
          setDetails((detailsData as OrgDetails) || { members: [], roles: [], teams: [] });
        }
      } catch (error) {
        console.error("Error fetching organization data:", error);
      }
    };

    fetchData();
  }, []);
  const defaultOrgMutation = useMutation(api.organization.organization.defaultOrganisation);

  // CONVEX HOOKS FOR ACTIONS
  const createOrganizationAction = useMutation(api.organization.organization.createOrganization);
  const setActiveOrganizationAction = useMutation(api.organization.organization.setActiveOrganization);
  const inviteMemberAction = useMutation(api.organization.organization.inviteMember);
  const updateMemberRoleAction = useMutation(api.organization.organization.updateMemberRole);
  const removeMemberAction = useMutation(api.organization.organization.removeMember);
  const createTeamAction = useMutation(api.organization.organization.createTeam);
  const deleteTeamAction = useMutation(api.organization.organization.deleteTeam);
  const addTeamMemberAction = useMutation(api.organization.organization.addTeamMember);
  const removeTeamMemberAction = useMutation(api.organization.organization.removeTeamMember);
  const createRoleAction = useMutation(api.organization.organization.createRole);
  const updateRoleAction = useMutation(api.organization.organization.updateRole);
  const deleteRoleAction = useMutation(api.organization.organization.deleteRole);


  // Local State
  const [newOrgName, setNewOrgName] = React.useState("");
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviteRole, setInviteRole] = React.useState<string>("member");
  const [newTeamName, setNewTeamName] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  // Roles & permissions state
  const [editingRoleId, setEditingRoleId] = React.useState<string | null>(null);
  const [roleForm, setRoleForm] = React.useState<{
    id: string;
    name: string;
    permissions: string[];
  }>({ id: "", name: "", permissions: [] });

  // Derived State from Queries
  const isLoading = orgs === undefined || activeOrg === undefined;
  const isLoadingDetails = activeOrg !== null && details === undefined;
  const members: OrgMember[] = details?.members ?? [];
  const teams: Team[] = details?.teams ?? [];
  const teamMembers: Record<string, TeamMember[]> = details?.teamMembers ?? {};
  const roleDefs: RoleDefinition[] = details?.roles ?? [];

  React.useEffect(() => {
    if (orgs?.length === 0 && !isLoading) {
      defaultOrgMutation();
    }
  }, [orgs, isLoading, defaultOrgMutation]);

  const activeFeatures = React.useMemo(() => {
    const features = activeOrg?.metadata?.features ?? FEATURES_DEFAULT;
    return Object.entries(features)
      .filter(([, v]) => !!v)
      .map(([k]) => k);
  }, [activeOrg]);


  async function handleSwitchOrg(id: string) {
    if (id === activeOrg?.id) return;
    setBusy(true);
    try {
      await setActiveOrganizationAction({ organizationId: id });
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to switch organization");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateOrg() {
    if (!newOrgName.trim()) return toast.error("Enter a name");
    setBusy(true);
    try {
      await createOrganizationAction({
        name: newOrgName.trim(),
        slug: newOrgName.trim().toLowerCase().replace(/\s+/g, "-"),
      });
      toast.success("Organization created");
      setNewOrgName("");
    } catch (e: any) {
      toast.error(e?.message ?? "Create failed");
    } finally {
      setBusy(false);
    }
  }
  
  async function handleInvite() {
    if (!activeOrg?.id) return;
    if (!inviteEmail.trim()) return toast.error("Enter an email");
    setBusy(true);
    try {
      await inviteMemberAction({
        organizationId: activeOrg.id,
        email: inviteEmail.trim(),
        role: inviteRole,
      });
      toast.success("Invitation sent");
      setInviteEmail("");
    } catch (e: any) {
      toast.error(e?.message ?? "Invite failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateMemberRole(memberId: string, role: string) {
    if (!activeOrg?.id) return;
    const toastId = toast.loading("Updating role...");
    try {
      await updateMemberRoleAction({
        organizationId: activeOrg.id,
        memberId,
        role,
      });
      toast.success("Role updated", { id: toastId });
    } catch (e: any) {
      toast.error(e?.message ?? "Update failed", { id: toastId });
    }
  }

  async function handleRemoveMember(memberId: string) {
    if (!activeOrg?.id) return;
    const tid = toast.loading("Removing member…");
    try {
      await removeMemberAction({
        organizationId: activeOrg.id,
        memberId: memberId,
      });
      toast.success("Member removed", { id: tid });
    } catch (e: any) {
      toast.error(e?.message ?? "Remove failed", { id: tid });
    }
  }

  async function handleCreateTeam() {
    if (!activeOrg?.id) return;
    if (!newTeamName.trim()) return toast.error("Enter a team name");
    setBusy(true);
    try {
      await createTeamAction({
        organizationId: activeOrg.id,
        name: newTeamName.trim(),
      });
      toast.success("Team created");
      setNewTeamName("");
    } catch (e: any) {
      toast.error(e?.message ?? "Create team failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteTeam(teamId: string) {
    if (!activeOrg?.id) return;
    const tid = toast.loading("Deleting team…");
    try {
      await deleteTeamAction({
        organizationId: activeOrg.id,
        teamId,
      });
      toast.success("Team deleted", { id: tid });
    } catch (e: any) {
      toast.error(e?.message ?? "Delete team failed", { id: tid });
    }
  }

  async function handleAddTeamMember(
    teamId: string,
    email: string,
    role: "admin" | "member" | "viewer"
  ) {
    if (!activeOrg?.id) return;
    if (!email.trim()) return toast.error("Enter an email");
    setBusy(true);
    try {
      const member = members.find((m) => m.email === email.trim());
      if (!member) {
        return toast.error("User must be a member of the organization first. Invite them above.");
      }
      await addTeamMemberAction({
        organizationId: activeOrg.id,
        teamId,
        email: email.trim(),
        role,
      });
      toast.success("Team member added");
    } catch (e: any) {
      toast.error(e?.message ?? "Add member failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveTeamMember(teamId: string, memberId: string) {
    if (!activeOrg?.id) return;
    const tid = toast.loading("Removing from team…");
    try {
      await removeTeamMemberAction({
        organizationId: activeOrg.id,
        teamId,
        memberId,
      });
      toast.success("Removed from team", { id: tid });
    } catch (e: any) {
      toast.error(e?.message ?? "Remove failed", { id: tid });
    }
  }

  const allPermKeys = React.useMemo(() => Object.values(PERM) as string[], []);

  function isFeatureEnabledForKey(key: string) {
    const feature = (PERM_TO_FEATURE as any)[key];
    return !feature || activeFeatures.includes(feature);
  }

  const roleOptions = React.useMemo(() => {
    const builtIn = [
      { id: "owner", name: "Owner" },
      { id: "admin", name: "Admin" },
      { id: "member", name: "Member" },
    ];
    const dynamic = roleDefs.map((def) => ({ id: def.role, name: def.role }));
    const combined = [...builtIn, ...dynamic];
    return combined.filter((role, index, self) => index === self.findIndex((r) => r.id === role.id));
  }, [roleDefs]);

  function beginCreateRole() {
    setEditingRoleId("__new__");
    setRoleForm({ id: "", name: "", permissions: [] });
  }

  function beginEditRole(roleId: Id<"organizationRole">) {
    const def = roleDefs.find((r) => r._id === roleId);
    if (!def) return;

    const flatPermissions = Object.entries(def.permission || {}).flatMap(
      ([resource, actions]) =>
        (actions as string[]).map((action) => `${resource}:${action}`)
    );

    setEditingRoleId(roleId);
    setRoleForm({
      id: def.role,
      name: def.role,
      permissions: flatPermissions,
    });
  }
  function cancelEditRole() {
    setEditingRoleId(null);
  }

  async function saveRole() {
    if (!activeOrg?.id) return;
    const isNew = editingRoleId === "__new__";
    const roleName = isNew ? roleForm.id.trim() : roleForm.name;

    if (!roleName) return toast.error("Role Name (ID) is required");

    const permissions = roleForm.permissions.reduce(
      (acc, perm) => {
        if (perm === "*") return acc;
        const [resource, ...actionParts] = perm.split(":");
        const action = actionParts.join(":");
        if (!acc[resource]) acc[resource] = [];
        if (action) acc[resource].push(action);
        return acc;
      },
      {} as Record<string, string[]>
    );

    setBusy(true);
    try {
      if (isNew) {
        await createRoleAction({
          organizationId: activeOrg.id,
          role: roleName,
          permission: permissions,
        });
      } else {
        await updateRoleAction({
          organizationId: activeOrg.id,
          roleId: editingRoleId as Id<"organizationRole">,
          permission: permissions,
        });
      }
      toast.success("Role saved successfully");
      setEditingRoleId(null);
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to save role");
    } finally {
      setBusy(false);
    }
  }

  async function removeRole(roleId: Id<"organizationRole">) {
    if (!activeOrg?.id) return;
    const toastId = toast.loading("Deleting role...");
    try {
      await deleteRoleAction({
        organizationId: activeOrg.id,
        roleId: roleId,
      });
      toast.success("Role deleted", { id: toastId });
    } catch (e: any) {
      toast.error(e?.message ?? "Delete failed", { id: toastId });
    }
  }

  return (
    <ScrollArea className="h-full w-full">
        <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-8">
            <div className="relative overflow-hidden rounded-xl border bg-gradient-to-b from-muted/50 to-background p-4 md:p-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10">
                            <Building2 className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                            <h1 className="text-xl font-semibold tracking-tight md:text-2xl">
                                Organizations
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                Create orgs, manage people and teams, and fine-tune
                                permissions.
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Select
                            value={activeOrg?.id ?? ""}
                            onValueChange={handleSwitchOrg}
                            disabled={isLoading || busy}
                        >
                            <SelectTrigger className="w-64">
                                <SelectValue placeholder="Select organization..." />
                            </SelectTrigger>
                            <SelectContent>
                                {(orgs ?? []).map((o) => (
                                    <SelectItem key={o.id} value={o.id}>
                                        {o.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            <Card className="border-muted-foreground/20">
                <CardHeader className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                    <div>
                        <CardTitle>Create or switch organizations</CardTitle>
                        <CardDescription>
                            Spin up an org and invite collaborators.
                        </CardDescription>
                    </div>
                    <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                        <Input
                            value={newOrgName}
                            onChange={(e) => setNewOrgName(e.target.value)}
                            placeholder="New organization name"
                            className="sm:w-72"
                            aria-label="New organization name"
                        />
                        <Button
                            onClick={handleCreateOrg}
                            disabled={busy || !newOrgName.trim()}
                        >
                            <Plus className="mr-2 h-4 w-4" />
                            Create organization
                        </Button>
                    </div>
                </CardHeader>
                {(isLoading || isLoadingDetails) && (
                    <CardContent className="py-10">
                        <div className="flex justify-center">
                            <FancyLoader
                                variant="ring"
                                size="md"
                                label="Loading organization data..."
                            />
                        </div>
                    </CardContent>
                )}
            </Card>
            
            {activeOrg && !isLoadingDetails && (
                 <div className="grid gap-6 md:grid-cols-2">
                 <Card className="border-muted-foreground/20">
                   <CardHeader>
                     <div className="flex items-center justify-between">
                       <div>
                         <CardTitle className="flex items-center gap-2">
                           <Users className="h-5 w-5" />
                           Members
                         </CardTitle>
                         <CardDescription>
                           Invite teammates and assign roles.
                         </CardDescription>
                       </div>
                       {activeOrg && (
                         <Badge variant="secondary" className="text-xs">
                           {activeOrg.name}
                         </Badge>
                       )}
                     </div>
                   </CardHeader>
                   <CardContent className="space-y-4">
                     <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-3 md:flex-row md:items-end">
                       <div className="grid w-full gap-2 md:w-80">
                         <Label htmlFor="invite-email">Email</Label>
                         <Input
                           id="invite-email"
                           value={inviteEmail}
                           onChange={(e) => setInviteEmail(e.target.value)}
                           placeholder="teammate@example.com"
                         />
                       </div>
                       <div className="grid w-full gap-2 md:w-48">
                         <Label>Role</Label>
                         <Select
                           value={inviteRole}
                           onValueChange={(v: string) => setInviteRole(v)}
                         >
                           <SelectTrigger>
                             <SelectValue />
                           </SelectTrigger>
                           <SelectContent>
                             {roleOptions.map((r) => (
                               <SelectItem key={r.id} value={r.id}>
                                 {r.name}
                               </SelectItem>
                             ))}
                           </SelectContent>
                         </Select>
                       </div>
                       <Button
                         onClick={handleInvite}
                         disabled={!activeOrg?.id || busy || !inviteEmail.trim()}
                       >
                         <Plus className="mr-2 h-4 w-4" />
                         Send invite
                       </Button>
                     </div>
                     <div className="overflow-hidden rounded-lg border">
                       <Table>
                         <TableHeader>
                           <TableRow>
                             <TableHead>Name</TableHead>
                             <TableHead>Email</TableHead>
                             <TableHead>Role</TableHead>
                             <TableHead className="text-right">Actions</TableHead>
                           </TableRow>
                         </TableHeader>
                         <TableBody>
                           {members.map((m) => (
                             <TableRow key={m.id}>
                               <TableCell className="truncate">
                                 {m.name ?? "—"}
                               </TableCell>
                               <TableCell className="truncate">
                                 {m.email ?? "—"}
                               </TableCell>
                               <TableCell className="w-56">
                                 <Select
                                   value={m.role}
                                   onValueChange={(v: string) =>
                                     handleUpdateMemberRole(m.id, v)
                                   }
                                   disabled={busy}
                                 >
                                   <SelectTrigger>
                                     <SelectValue />
                                   </SelectTrigger>
                                   <SelectContent>
                                     {roleOptions.map((r) => (
                                       <SelectItem key={r.id} value={r.id}>
                                         {r.name}
                                       </SelectItem>
                                     ))}
                                   </SelectContent>
                                 </Select>
                               </TableCell>
                               <TableCell className="text-right">
                                 <Button
                                   variant="ghost"
                                   size="icon"
                                   onClick={() => handleRemoveMember(m.id)}
                                   aria-label="Remove"
                                   disabled={busy}
                                 >
                                   <Trash2 className="h-4 w-4 text-destructive" />
                                 </Button>
                               </TableCell>
                             </TableRow>
                           ))}
                           {members.length === 0 && (
                             <TableRow>
                               <TableCell
                                 colSpan={4}
                                 className="text-center text-sm text-muted-foreground"
                               >
                                 No members yet.
                               </TableCell>
                             </TableRow>
                           )}
                         </TableBody>
                       </Table>
                     </div>
                   </CardContent>
                 </Card>
       
                 <Card className="border-muted-foreground/20">
                   <CardHeader>
                     <CardTitle className="flex items-center gap-2">
                       <ShieldCheck className="h-5 w-5" />
                       Teams
                     </CardTitle>
                     <CardDescription>
                       Group members by function or product domain.
                     </CardDescription>
                   </CardHeader>
                   <CardContent className="space-y-4">
                     <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-3 md:flex-row md:items-end">
                       <div className="grid w-full gap-2 md:w-80">
                         <Label>Team name</Label>
                         <Input
                           value={newTeamName}
                           onChange={(e) => setNewTeamName(e.target.value)}
                           placeholder="e.g. Messaging"
                         />
                       </div>
                       <Button
                         onClick={handleCreateTeam}
                         disabled={!activeOrg?.id || busy || !newTeamName.trim()}
                       >
                         <Plus className="mr-2 h-4 w-4" />
                         Create team
                       </Button>
                     </div>
                     {teams.length === 0 ? (
                       <div className="rounded-lg border p-4 text-sm text-muted-foreground">
                         No teams yet.
                       </div>
                     ) : (
                       <div className="space-y-4">
                         {teams.map((t) => (
                           <TeamPanel
                             key={t.id}
                             team={t}
                             members={teamMembers[t.id] || []}
                             onAdd={(email, role) =>
                               handleAddTeamMember(t.id, email, role)
                             }
                             onRemove={(memberId) =>
                               handleRemoveTeamMember(t.id, memberId)
                             }
                             onDelete={() => handleDeleteTeam(t.id)}
                           />
                         ))}
                       </div>
                     )}
                   </CardContent>
                 </Card>
               </div>
            )}
           
            {activeOrg && !isLoadingDetails && (
                 <Card className="border-muted-foreground/20">
                 <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                   <div>
                     <CardTitle className="flex items-center gap-2">
                       <KeyRound className="h-5 w-5" />
                       Roles & Permissions
                     </CardTitle>
                     <CardDescription>
                       Manage dynamic role definitions for this organization.
                     </CardDescription>
                   </div>
                   <div className="flex gap-2">
                     <Button
                       variant="outline"
                       onClick={beginCreateRole}
                       disabled={!activeOrg}
                     >
                       New role
                     </Button>
                   </div>
                 </CardHeader>
                 <CardContent className="space-y-4">
                   <div className="overflow-hidden rounded-lg border">
                     <Table>
                       <TableHeader>
                         <TableRow>
                           <TableHead>Role</TableHead>
                           <TableHead className="hidden md:table-cell">
                             Permissions
                           </TableHead>
                           <TableHead className="text-right">Actions</TableHead>
                         </TableRow>
                       </TableHeader>
                       <TableBody>
                         {roleOptions.map((role) => {
                           const def = roleDefs.find((r) => r.role === role.id);
                           const isBuiltIn = ["owner", "admin", "member"].includes(
                             role.id
                           );
                           const flatPermissions = def
                             ? Object.entries(def.permission || {}).flatMap(
                                 ([resource, actions]) =>
                                   (actions as string[]).map(
                                     (action) => `${resource}:${action}`
                                   )
                               )
                             : [];
       
                           return (
                             <TableRow key={role.id}>
                               <TableCell className="font-medium">
                                 {role.name}
                               </TableCell>
                               <TableCell className="hidden md:table-cell align-top">
                                 <div className="flex flex-wrap gap-1 max-w-xl">
                                   {isBuiltIn ? (
                                     <Badge
                                       variant="outline"
                                       className="font-mono text-[10px]"
                                     >
                                       BUILT-IN (Full Access)
                                     </Badge>
                                   ) : flatPermissions.length > 0 ? (
                                     flatPermissions.map((p) => (
                                       <Badge
                                         key={p}
                                         variant={
                                           isFeatureEnabledForKey(p)
                                             ? "secondary"
                                             : "outline"
                                         }
                                         className="font-mono text-[10px]"
                                       >
                                         {p}
                                       </Badge>
                                     ))
                                   ) : (
                                     <span className="text-xs text-muted-foreground">
                                       No custom permissions
                                     </span>
                                   )}
                                 </div>
                               </TableCell>
                               <TableCell className="text-right">
                                 {!isBuiltIn && def && (
                                   <div className="flex justify-end gap-1">
                                     <Button
                                       size="sm"
                                       variant="outline"
                                       onClick={() => beginEditRole(def._id)}
                                       disabled={busy}
                                     >
                                       Edit
                                     </Button>
                                     <Button
                                       size="sm"
                                       variant="ghost"
                                       onClick={() => removeRole(def._id)}
                                       disabled={busy}
                                     >
                                       <Trash2 className="h-4 w-4 text-destructive" />
                                     </Button>
                                   </div>
                                 )}
                               </TableCell>
                             </TableRow>
                           );
                         })}
                       </TableBody>
                     </Table>
                   </div>
       
                   {editingRoleId && (
                     <div className="rounded-lg border p-4 space-y-4">
                       <h3 className="text-lg font-semibold">
                         {editingRoleId === "__new__"
                           ? "Create New Role"
                           : `Editing '${roleForm.name}'`}
                       </h3>
                       <div className="grid md:grid-cols-3 gap-4">
                         <div className="space-y-1">
                           <Label htmlFor="role-id">Role Name (ID)</Label>
                           <Input
                             id="role-id"
                             value={roleForm.id}
                             onChange={(e) =>
                               setRoleForm((f) => ({
                                 ...f,
                                 id: e.target.value.trim().toLowerCase(),
                                 name: e.target.value.trim(),
                               }))
                             }
                             placeholder="e.g. technician"
                             disabled={editingRoleId !== "__new__"}
                           />
                           <p className="text-xs text-muted-foreground">
                             Unique identifier. Cannot be changed after creation.
                           </p>
                         </div>
                       </div>
                       <div className="space-y-2">
                         <Label>Permissions</Label>
                         <p className="text-sm text-muted-foreground">
                           Select the permissions this role should have.
                         </p>
                         <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2 border p-3 rounded-md">
                           {allPermKeys.map((p) => {
                             if (p === "*") return null;
                             const checked = roleForm.permissions.includes(p);
                             const disabled = !isFeatureEnabledForKey(p);
                             return (
                               <label
                                 key={p}
                                 className={cn(
                                   "flex items-center gap-2 rounded-md border p-2 transition-colors hover:bg-muted/50",
                                   disabled && "opacity-60 cursor-not-allowed"
                                 )}
                               >
                                 <Checkbox
                                   checked={checked}
                                   onCheckedChange={(c) => {
                                     setRoleForm((f) => {
                                       const next = new Set(f.permissions);
                                       if (c) next.add(p);
                                       else next.delete(p);
                                       return { ...f, permissions: Array.from(next) };
                                     });
                                   }}
                                   disabled={disabled}
                                 />
                                 <span className="text-xs font-mono truncate">
                                   {p}
                                 </span>
                                 {disabled && (
                                   <TooltipProvider>
                                     <Tooltip>
                                       <TooltipTrigger asChild>
                                         <Info className="ml-auto h-3 w-3 text-amber-500" />
                                       </TooltipTrigger>
                                       <TooltipContent>
                                         <p>Feature not available in current plan</p>
                                       </TooltipContent>
                                     </Tooltip>
                                   </TooltipProvider>
                                 )}
                               </label>
                             );
                           })}
                         </div>
                       </div>
                       <div className="flex justify-end gap-2 pt-2">
                         <Button variant="outline" onClick={cancelEditRole}>
                           Cancel
                         </Button>
                         <Button onClick={saveRole} disabled={busy}>
                           {busy && (
                             <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                           )}
                           <CheckCircle2 className="mr-2 h-4 w-4" />
                           Save Role
                         </Button>
                       </div>
                     </div>
                   )}
                 </CardContent>
               </Card>
            )}
           
        </div>
    </ScrollArea>
  );
}

function TeamPanel({
  team,
  members,
  onAdd,
  onRemove,
  onDelete,
}: {
  team: Team;
  members: TeamMember[];
  onAdd: (email: string, role: "admin" | "member" | "viewer") => void;
  onRemove: (memberId: string) => void;
  onDelete: () => void;
}) {
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState<"admin" | "member" | "viewer">(
    "member"
  );

  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="flex items-center justify-between bg-muted/40 px-3 py-2">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium">{team.name}</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          aria-label="Delete team"
        >
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </div>
      <div className="space-y-3 p-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <Input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="member@example.com"
            className="md:w-80"
            aria-label="Team member email"
          />
          <Select
            value={role}
            onValueChange={(v: "admin" | "member" | "viewer") => setRole(v)}
          >
            <SelectTrigger className="md:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="member">Member</SelectItem>
              <SelectItem value="viewer">Viewer</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={() => onAdd(email, role)} disabled={!email.trim()}>
            <Plus className="mr-2 h-4 w-4" />
            Add
          </Button>
        </div>
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="truncate">{m.email ?? "—"}</TableCell>
                  <TableCell className="capitalize">{m.role}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onRemove(m.id)}
                      aria-label="Remove from team"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {members.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="text-center text-sm text-muted-foreground"
                  >
                    No team members yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}