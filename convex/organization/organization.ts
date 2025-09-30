// holder/convex/organization.ts
// "use node";

import { v } from "convex/values";
import { action, mutation, query } from "../_generated/server";
import { authComponent, createAuth } from "../auth";
import { DEFAULT_ROLE_DEFINITIONS, FEATURES_DEFAULT } from "../permissions";

// This mutation was previously in a separate file
export const defaultOrganisation = mutation({
  handler: async (ctx) => {
    const userMetadata = await authComponent.safeGetAuthUser(ctx);
    if (!userMetadata) return { error: "not authenticated" };

    try {
      const auth = createAuth(ctx);
      const headers = await authComponent.getHeaders(ctx);

      const data = await auth.api.listOrganizations({ headers });

      if (data.length === 0) {
        try {
          const orgResponse = await auth.api.createOrganization({
            body: {
              name: `Default Organization`,
              slug: `org-${userMetadata.email.split("@")[0]}`,
              metadata: { features: FEATURES_DEFAULT },
            },
            headers,
          });

          const newOrgId = orgResponse?.id;
          if (!newOrgId) return;

          for (const [roleId, roleDef] of Object.entries(
            DEFAULT_ROLE_DEFINITIONS
          )) {
            if (["admin", "owner", "member"].includes(roleId)) continue;

            const permissions = roleDef.permissions.reduce(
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

            await auth.api.createOrgRole({
              body: {
                organizationId: newOrgId,
                role: roleId,
                permission: permissions,
              },
              headers,
            });
          }

          await auth.api.setActiveOrganization({
            body: {
              organizationId: newOrgId,
            },
          });
        } catch (error) {
          console.error("Error in afterUserCreate hook:", error);
        }
      }
    } catch (e) {
      console.error("------------ defaultOrganisation error ----------", e);
    }
  },
});

export const getOrganizations = mutation({
  handler: async (ctx) => {
    const auth = createAuth(ctx);
    const headers = await authComponent.getHeaders(ctx);
    const result = await auth.api.listOrganizations({ headers });

    return result;
  },
});

export const getActiveOrganization = mutation({
  handler: async (ctx) => {
    const auth = createAuth(ctx);
    const headers = await authComponent.getHeaders(ctx);
    const result = await auth.api.getFullOrganization({ headers });

    return result;
  },
});

export const getOrganizationDetails = mutation({
  args: { organizationId: v.string() },
  handler: async (ctx, { organizationId }) => {
    if (!organizationId) return null;
    const auth = createAuth(ctx);
    const headers = await authComponent.getHeaders(ctx);

    const authUser = await authComponent.getAuthUser(ctx);
    console.log(
      `[getOrganizationDetails] User ${JSON.stringify(authUser)} fetching details for org: ${organizationId}`
    );

    const [membersRes, rolesRes, teamsRes] = await Promise.all([
      auth.api.listMembers({ query: { organizationId, limit: 200 }, headers }),
      auth.api.listOrgRoles({ query: { organizationId }, headers }),
      auth.api.listOrganizationTeams({ query: { organizationId }, headers }),
    ]);

    const members = (membersRes.members ?? []).map((m: any) => ({
      id: m.id,
      userId: m.userId,
      email: m.user.email,
      name: m.user.name,
      role: m.role,
    }));

    const teams = (teamsRes ?? []).map((t: any) => ({
      id: t.id,
      name: t.name,
      orgId: t.organizationId,
    }));

    return {
      members,
      roles: rolesRes ?? [],
      teams,
    };
  },
});

export const createOrganization = mutation({
  args: { name: v.string(), slug: v.string() },
  handler: async (ctx, { name, slug }) => {
    const auth = createAuth(ctx);
    const headers = await authComponent.getHeaders(ctx);
    const result = await auth.api.createOrganization({
      body: { name, slug, keepCurrentActiveOrganization: false },
      headers,
    });
    // if (result.error) throw new Error(result.error.message);
    return result;
  },
});

export const setActiveOrganization = mutation({
  args: { organizationId: v.string() },
  handler: async (ctx, { organizationId }) => {
    const auth = createAuth(ctx);
    const headers = await authComponent.getHeaders(ctx);
    const result = await auth.api.setActiveOrganization({
      body: { organizationId },
      headers,
    });
    // if (result.error) throw new Error(result.error.message);
    return result;
  },
});

export const inviteMember = mutation({
  args: {
    organizationId: v.string(),
    email: v.string(),
    role: v.string(),
  },
  handler: async (ctx, { organizationId, email, role }) => {
    try {
      console.log(organizationId, email, role);
      const auth = createAuth(ctx);
      const headers = await authComponent.getHeaders(ctx);
      const result = await auth.api.createInvitation({
        body: {
          organizationId,
          email,
          role: role as "admin" | "owner",
          resend: true,
        },
        headers,
      });
      return result;
    } catch (error) {
      console.log(error);
    }

    // if (result.error) throw new Error(result.error.message);
  },
});

export const updateMemberRole = mutation({
  args: {
    organizationId: v.string(),
    memberId: v.string(),
    role: v.string(),
  },
  handler: async (ctx, { organizationId, memberId, role }) => {
    const auth = createAuth(ctx);
    const headers = await authComponent.getHeaders(ctx);
    const result = await auth.api.updateMemberRole({
      body: { organizationId, memberId, role },
      headers,
    });
    // if (result.error) throw new Error(result.error.message);
    return result;
  },
});

export const removeMember = mutation({
  args: { organizationId: v.string(), memberId: v.string() },
  handler: async (ctx, { organizationId, memberId }) => {
    const auth = createAuth(ctx);
    const headers = await authComponent.getHeaders(ctx);
    const result = await auth.api.removeMember({
      body: { organizationId, memberIdOrEmail: memberId },
      headers,
    });
    // if (result.error) throw new Error(result.error.message);
    return result;
  },
});

export const createTeam = mutation({
  args: { organizationId: v.string(), name: v.string() },
  handler: async (ctx, { organizationId, name }) => {
    const auth = createAuth(ctx);
    const headers = await authComponent.getHeaders(ctx);
    const result = await auth.api.createTeam({
      body: { organizationId: organizationId, name },
      headers,
    });
    // if (result.error) throw new Error(result.error.message);
    return result;
  },
});

export const deleteTeam = mutation({
  args: { organizationId: v.string(), teamId: v.string() },
  handler: async (ctx, { organizationId, teamId }) => {
    const auth = createAuth(ctx);
    const headers = await authComponent.getHeaders(ctx);
    const result = await auth.api.removeTeam({
      body: { organizationId: organizationId, teamId },
      headers,
    });
    // if (result.error) throw new Error(result.error.message);
    return result;
  },
});

// export const addTeamMember = mutation({
//     args: {
//         organizationId: v.string(),
//         teamId: v.string(),
//         email: v.string(),
//         role: v.union(v.literal("admin"), v.literal("member"), v.literal("viewer")),
//     },
//     handler: async (ctx, { organizationId, teamId, email, role }) => {
//         const auth = createAuth(ctx);
//         const headers = await authComponent.getHeaders(ctx);
//         const result = await auth.api.addTeamMember({
//             body: { teamId,userId },
//             headers
//         });
//         // if (result.error) throw new Error(result.error.message);
//         return result;
//     }
// });

// export const removeTeamMember = mutation({
//     args: { organizationId: v.string(), teamId: v.string(), memberId: v.string() },
//     handler: async (ctx, { organizationId, teamId, memberId }) => {
//         const auth = createAuth(ctx);
//         const headers = await authComponent.getHeaders(ctx);
//         const result = await auth.api.removeTeamMember({
//             body: { teamId, memberId },
//             headers
//         });
//         // if (result.error) throw new Error(result.error.message);
//         return result;
//     }
// });

export const createRole = mutation({
  args: {
    organizationId: v.string(),
    role: v.string(),
    permission: v.any(),
  },
  handler: async (ctx, { organizationId, role, permission }) => {
    const auth = createAuth(ctx);
    const headers = await authComponent.getHeaders(ctx);
    const result = await auth.api.createOrgRole({
      body: { organizationId, role, permission },
      headers,
    });
    // if (result.error) throw new Error(result.error.message);
    return result;
  },
});

export const updateRole = mutation({
  args: {
    organizationId: v.string(),
    roleId: v.string(),
    permission: v.any(),
  },
  handler: async (ctx, { organizationId, roleId, permission }) => {
    const auth = createAuth(ctx);
    const headers = await authComponent.getHeaders(ctx);
    const result = await auth.api.updateOrgRole({
      body: { organizationId, roleId, data: { permission } },
      headers,
    });
    // if (result.error) throw new Error(result.error.message);
    return result;
  },
});

export const deleteRole = mutation({
  args: { organizationId: v.string(), roleId: v.string() },
  handler: async (ctx, { organizationId, roleId }) => {
    const auth = createAuth(ctx);
    const headers = await authComponent.getHeaders(ctx);
    const result = await auth.api.deleteOrgRole({
      body: { organizationId, roleId },
      headers,
    });
    // if (result.error) throw new Error(result.error.message);
    return result;
  },
});
