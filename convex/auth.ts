import {
  createClient,
  type GenericCtx,
  type AuthFunctions,
} from "@convex-dev/better-auth";
import type { Id, DataModel } from "./_generated/dataModel";
import { betterAuth } from "better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { apiKey, organization } from "better-auth/plugins";
import { passkey } from "better-auth/plugins/passkey";
import { api, components, internal } from "../convex/_generated/api";
import { polar, checkout, portal, webhooks } from "@polar-sh/better-auth";
import { Polar } from "@polar-sh/sdk";
import { createAccessControl } from "better-auth/plugins/access";
import {
  defaultStatements,
  ownerAc,
  adminAc,
} from "better-auth/plugins/organization/access";
import { PERM, DEFAULT_ROLE_DEFINITIONS } from "./permissions";
import schema from "./betterAuth/schema";
import { ActionCtx } from "./_generated/server";

const siteUrl = process.env.SITE_URL || "http://localhost:3000";

const polarClient = new Polar({
  accessToken: process.env.POLAR_ACCESS_TOKEN,
});

const customStatement = (Object.values(PERM) as string[]).reduce(
  (acc, perm) => {
    if (perm === "*") return acc;
    const [resource, ...actionParts] = perm.split(":");
    const action = actionParts.join(":");
    if (!acc[resource]) acc[resource] = [];
    if (action) acc[resource].push(action);
    return acc;
  },
  { ac: ["create", "read", "update", "delete"] } as Record<string, string[]>
);

// Combine the better-auth default statements with your custom ones
const combinedStatement = {
  ...defaultStatements,
  ...customStatement,
};

// Create the main Access Control List from the combined statements
export const ac = createAccessControl(combinedStatement);

// Create new, extended roles for owner and admin
// Start with their default permissions, then add all of your custom permissions to them.
const ownerRole = ac.newRole({
  ...ownerAc.statements, // <-- Keeps default owner permissions
  ...customStatement,    // <-- Adds all your custom permissions
});

const adminRole = ac.newRole({
  ...adminAc.statements, // <-- Keeps default admin permissions
  ...customStatement,    // <-- Adds all your custom permissions
});


// Typesafe way to pass Convex functions defined in this file
const authFunctions: AuthFunctions = internal.auth;

// Initialize the component
export const authComponent = createClient<DataModel, typeof schema>(components.betterAuth, {
  authFunctions,
  local: {
    schema: schema,
  },
  triggers: {
    user: {
      onCreate: async (ctx, authUser) => {
        // Any `onCreateUser` logic should be moved here
        const userId = await ctx.db.insert("users", {
          email: authUser.email,
          name: authUser.name,
        });
        // Instead of returning the user id, we set it to the component
        // user table manually. This is no longer required behavior, but
        // is necessary when migrating from previous versions to avoid
        // a required database migration.
        // This helper method exists solely to facilitate this migration.
        await authComponent.setUserId(ctx, authUser._id, userId);
      },
      onUpdate: async (ctx, oldUser, newUser) => {
        // Any `onUpdateUser` logic should be moved here
      },
      onDelete: async (ctx, authUser) => {
        await ctx.db.delete(authUser.userId as Id<"users">);
      },
    },
  },
});

export const createAuth = (
  ctx: GenericCtx<DataModel>,
  { optionsOnly } = { optionsOnly: false }
) =>
  betterAuth({
    baseURL: siteUrl,
    database: authComponent.adapter(ctx),
    socialProviders: {
      github: {
        clientId: process.env.GITHUB_CLIENT_ID as string,
        clientSecret: process.env.GITHUB_CLIENT_SECRET as string,
      },
    },
    plugins: [
      convex(),
      passkey(),
      organization({
        teams: { enabled: true },
        ac,
        dynamicAccessControl: {
          enabled: true,
        },
        roles: {
          owner: ownerRole,
          admin: adminRole,
        },
        allowUserToCreateOrganization: true, // Will gate with
        creatorRole: 'owner',
        invitationExpiresIn: 24 * 60 * 60 * 7, // 7 days
        membershipLimit: 100,
        organizationLimit: 3,
        sendInvitationEmail: async (data) => {
          // Send invitation email via Resend
          await (ctx as ActionCtx).scheduler.runAfter(
            0,
            api.organization.email.sendOrganizationInviteEmail,
            {
              acceptUrl: `${process.env.SITE_URL!}/w/${data.organization.slug}?invite=${data.id}&orgNm=${data.organization.name}&invtrNm=${data.inviter.user.name}`,
              invitationId: data.id,
              inviterEmail: data.inviter.user.email,
              inviterName: data.inviter.user.name || 'Team Admin',
              organizationName: data.organization.name,
              role: data.role,
              to: data.email,
            }
          );
        },
      }),
    ],
    logger: {
      disabled: optionsOnly,
    },
  });

export const { onCreate, onUpdate, onDelete } = authComponent.triggersApi();
