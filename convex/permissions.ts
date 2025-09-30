// lib/permissions.ts
// Shared permission keys, features, defaults for org metadata roles.

export type FeatureKey = "scheduler" | "knowledgeBase" | "autoresponder" | "integrations";

export const FEATURES_DEFAULT: Record<FeatureKey, boolean> = {
  scheduler: false,
  knowledgeBase: true,
  autoresponder: true,
  integrations: true,
};

// Permission keys (namespaced)
export const PERM = {
  // Organization
  ORG_SETTINGS_READ: "org:settings:read",
  ORG_SETTINGS_WRITE: "org:settings:write",
  ORG_MEMBERS_READ: "org:members:read",
  ORG_MEMBERS_INVITE: "org:members:invite",
  ORG_MEMBERS_ROLE_UPDATE: "org:members:role:update",
  ORG_ROLES_MANAGE: "org:roles:manage",
  ORG_BILLING_VIEW: "org:billing:view",
  ORG_BILLING_MANAGE: "org:billing:manage",
  INTEGRATIONS_READ: "integrations:read",
  INTEGRATIONS_MANAGE: "integrations:manage",
  WEBHOOKS_MANAGE: "webhooks:manage",
  // Instances
  INSTANCE_READ: "instance:read",
  INSTANCE_CREATE: "instances:create",
  INSTANCE_UPDATE: "instances:update",
  INSTANCE_DELETE: "instances:delete",
  INSTANCE_MESSAGES_READ: "instance:messages:read",
  INSTANCE_MESSAGES_SEND: "instance:messages:send",
  INSTANCE_AUDIENCE_READ: "instance:audience:read",
  INSTANCE_AUDIENCE_WRITE: "instance:audience:write",
  INSTANCE_SCHEDULER_MANAGE: "instance:scheduler:manage",
  INSTANCE_LABELS_WRITE: "instance:labels:write",
  // Knowledge Base
  KB_FILES_READ: "kb:files:read",
  KB_FILES_WRITE: "kb:files:write",
  // Autoresponder rules
  AUTORESP_RULES_READ: "autoresponder:rules:read",
  AUTORESP_RULES_WRITE: "autoresponder:rules:write",
  // Chats
  CHATS_READ: "chats:read",
  CHATS_REPLY: "chats:reply",
  ESCALATIONS_HANDLE: "escalations:handle",
} as const;

export type PermissionKey = (typeof PERM)[keyof typeof PERM] | "*";

// Map permission to feature flag (when relevant)
export const PERM_TO_FEATURE: Partial<Record<PermissionKey, FeatureKey>> = {
  [PERM.INSTANCE_SCHEDULER_MANAGE]: "scheduler",
  [PERM.KB_FILES_READ]: "knowledgeBase",
  [PERM.KB_FILES_WRITE]: "knowledgeBase",
  [PERM.AUTORESP_RULES_READ]: "autoresponder",
  [PERM.AUTORESP_RULES_WRITE]: "autoresponder",
  [PERM.INTEGRATIONS_READ]: "integrations",
  [PERM.INTEGRATIONS_MANAGE]: "integrations",
};

export type RoleDefinition = {
  name: string;
  description?: string;
  permissions: PermissionKey[];
};

// Default roles seeded on org creation
export const DEFAULT_ROLE_DEFINITIONS: Record<string, RoleDefinition> = {
  owner: {
    name: "Owner",
    description: "Full access to all organization and instance features.",
    permissions: ["*"],
  },
  admin: {
    name: "Admin",
    description: "Full access to all organization and instance features.",
    permissions: ["*"],
  },
  technician: {
    name: "Technician",
    description: "Manage knowledge base, audiences, and autoresponder.",
    permissions: [
      PERM.KB_FILES_READ,
      PERM.KB_FILES_WRITE,
      PERM.INSTANCE_AUDIENCE_READ,
      PERM.INSTANCE_AUDIENCE_WRITE,
      PERM.AUTORESP_RULES_READ,
      PERM.AUTORESP_RULES_WRITE,
      PERM.INSTANCE_READ,
    ],
  },
  customerCare: {
    name: "Customer Care",
    description: "Handle chats, replies, and scheduler operations if enabled.",
    permissions: [
      PERM.CHATS_READ,
      PERM.CHATS_REPLY,
      PERM.INSTANCE_MESSAGES_READ,
      PERM.INSTANCE_MESSAGES_SEND,
      PERM.INSTANCE_SCHEDULER_MANAGE,
      PERM.INSTANCE_READ,
      PERM.ESCALATIONS_HANDLE,
    ],
  },
  viewer: {
    name: "Viewer",
    description: "Read-only access to dashboards and instances.",
    permissions: [
      PERM.ORG_SETTINGS_READ,
      PERM.INTEGRATIONS_READ,
      PERM.INSTANCE_READ,
      PERM.KB_FILES_READ,
      PERM.CHATS_READ,
    ],
  },
};

export function matchPermission(perms: PermissionKey[], key: string) {
  if (!Array.isArray(perms)) return false;
  if (perms.includes("*")) return true;
  if (perms.includes(key as PermissionKey)) return true;
  // Prefix wildcards like org:* or org:members:*
  const parts = key.split(":");
  for (let i = parts.length; i > 0; i--) {
    const prefix = parts.slice(0, i).join(":") + ":*";
    if (perms.includes(prefix as PermissionKey)) return true;
  }
  return false;
}
