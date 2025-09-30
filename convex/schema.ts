import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // NOTE: User and Organization tables are omitted as they will be handled
  // by an external service like `better-auth`. We will still store the
  // `organizationId` string in relevant tables to maintain tenancy.
  users: defineTable({
    email: v.string(),
    name: v.string(),
  }),

  // =================================================================
  // SECTION 1: THE INSTANCE AND ITS CONFIGURATIONS
  // =================================================================

  /**
   * Represents a single WhatsApp instance. This is the central hub entity.
   * Based on the /instance/fetchInstances response and webhook payloads.
   */
  instances: defineTable({
    // The ID of the owning organization from your auth provider.
    organizationId: v.string(),
    description: v.string(),
    displayName: v.string(),

    // Core Identifiers from Evolution API
    instanceName: v.string(),
    instanceId: v.string(), // The UUID, e.g., "fab6e1c7-b1b2-49cb-b8d1-d037da76f9dd"

    // Connection & Profile Information
    status: v.union(
      v.literal("connected"),
      v.literal("connecting"),
      v.literal("disconnected"),
      v.literal("created")
    ), // "open", "close", "connecting"

    // ADDED: The base64 QR code for linking the instance. Populated by webhooks.
    qrCode: v.optional(
      v.object({
        base64: v.optional(v.string()),
        code: v.optional(v.string()),
      })
    ),

    ownerJid: v.optional(v.string()), // The instance's own phone number JID
    profile: v.optional(
      v.object({
        pushname: v.optional(v.string()), // The WhatsApp profile name
        platform: v.optional(v.string()), // "android", "ios", etc.
        profilePictureUrl: v.optional(v.string()),
      })
    ),
    instructions: v.optional(v.string()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_instance_name", ["instanceName"]),

  /**
   * Stores the specific settings for an instance.
   * Based on the /settings/get endpoint and the "settings" object in instance responses.
   */
  instanceSettings: defineTable({
    instanceId: v.id("instances"),
    rejectCall: v.optional(v.boolean()),
    msgCall: v.optional(v.string()),
    groupsIgnore: v.optional(v.boolean()),
    alwaysOnline: v.optional(v.boolean()),
    readMessages: v.optional(v.boolean()),
    readStatus: v.optional(v.boolean()),
    syncFullHistory: v.optional(v.boolean()),
    wavoipToken: v.optional(v.string()),
  }).index("by_instance", ["instanceId"]),

  // =================================================================
  // SECTION 2: WHATSAPP ENTITIES (CHATS, CONTACTS, MESSAGES)
  // =================================================================

  /**
   * Represents a contact (a person or business).
   * Populated from /chat/findContacts and CONTACTS_* webhooks.
   */
  contacts: defineTable({
    instanceId: v.id("instances"),
    organizationId: v.string(),
    jid: v.string(), // e.g., "1234567890@s.whatsapp.net"
    name: v.optional(v.string()),
    pushName: v.optional(v.string()),
    profilePictureUrl: v.optional(v.any()),
    isBusiness: v.optional(v.boolean()),
    isBlocked: v.optional(v.boolean()),
  }).index("by_instance_and_jid", ["instanceId", "jid"]),

  /**
   * Represents a conversation thread (1-on-1 chat or group).
   * Populated from /chat/findChats and CHATS_* webhooks.
   */
  chats: defineTable({
    instanceId: v.id("instances"),
    organizationId: v.string(),
    jid: v.string(),
    name: v.optional(v.string()),
    unreadCount: v.optional(v.number()),
    isMuted: v.optional(v.boolean()),
    isArchived: v.optional(v.boolean()),
    isPinned: v.optional(v.boolean()),
    lastMessageTimestamp: v.optional(v.number()),
    presence: v.optional(
      v.object({
        participantJid: v.string(),
        state: v.string(),
        updatedAt: v.number(),
      })
    ),
    isGroup: v.boolean(),
    groupMetadata: v.optional(
      v.object({
        subject: v.string(),
        ownerJid: v.optional(v.string()),
        creationTimestamp: v.optional(v.number()),
        description: v.optional(v.string()),
        isLocked: v.optional(v.boolean()),
        ephemeralDuration: v.optional(v.number()),
        inviteCode: v.optional(v.string()),
        participants: v.array(
          v.object({
            id: v.string(),
            admin: v.optional(
              v.union(v.literal("admin"), v.literal("superadmin"))
            ),
          })
        ),
      })
    ),
  }).index("by_instance_and_jid", ["instanceId", "jid"]),

  /**
   * Represents a single message. This is the most detailed table.
   * Populated by MESSAGES_* webhooks.
   */
  messages: defineTable({
    instanceId: v.id("instances"),
    organizationId: v.string(),
    messageId: v.string(),
    chatJid: v.string(),
    authorJid: v.optional(v.string()),
    fromMe: v.boolean(),
    timestamp: v.number(),
    status: v.optional(v.string()),
    isRevoked: v.optional(v.boolean()),
    isEdited: v.optional(v.boolean()),
    content: v.union(
      v.object({ type: v.literal("text"), text: v.string() }),
      v.object({
        type: v.literal("extendedText"),
        text: v.string(),
        preview: v.optional(
          v.object({
            title: v.optional(v.string()),
            description: v.optional(v.string()),
            url: v.optional(v.string()),
          })
        ),
      }),
      v.object({
        type: v.literal("media"),
        mediaType: v.union(
          v.literal("image"),
          v.literal("video"),
          v.literal("audio"),
          v.literal("document"),
          v.literal("sticker")
        ),
        caption: v.optional(v.string()),
        url: v.optional(v.string()),
        mimeType: v.optional(v.string()),
        fileSize: v.optional(v.number()),
        fileName: v.optional(v.string()),
        cachedMediaId: v.optional(v.id("media")),
      }),
      v.object({
        type: v.literal("location"),
        latitude: v.number(),
        longitude: v.number(),
        name: v.optional(v.string()),
        address: v.optional(v.string()),
      }),
      v.object({
        type: v.literal("contact"),
        displayName: v.string(),
        vcard: v.string(),
      }),
      v.object({
        type: v.literal("reaction"),
        reaction: v.string(),
        targetMessageId: v.string(),
      }),
      v.object({
        type: v.literal("poll"),
        name: v.string(),
        options: v.array(v.string()),
        selectableOptionsCount: v.number(),
      }),
      v.object({
        type: v.literal("button"),
        text: v.string(),
        footer: v.optional(v.string()),
        buttons: v.array(
          v.object({
            buttonId: v.string(),
            buttonText: v.object({ displayText: v.string() }),
            type: v.number(),
          })
        ),
      }),
      v.object({
        type: v.literal("list"),
        text: v.string(),
        title: v.string(),
        buttonText: v.string(),
        sections: v.array(
          v.object({
            title: v.string(),
            rows: v.array(
              v.object({
                title: v.string(),
                rowId: v.string(),
                description: v.optional(v.string()),
              })
            ),
          })
        ),
      }),
      v.object({ type: v.literal("unsupported"), rawPayload: v.any() })
    ),
    quotedMessage: v.optional(
      v.object({
        messageId: v.string(),
        authorJid: v.string(),
        preview: v.optional(v.string()),
      })
    ),
  })
    // Index for efficiently fetching all messages in a chat, sorted by time. CRUCIAL for chat UIs.
    .index("by_instance_and_chat_and_timestamp", [
      "instanceId",
      "chatJid",
      "timestamp",
    ])
    // Index for quickly finding a specific message to update its status or check for existence. CRUCIAL for webhooks.
    .index("by_message_id", ["messageId"]),

  /**
   * Optional table to cache media files within Convex's file storage.
   */
  media: defineTable({
    instanceId: v.id("instances"),
    organizationId: v.string(),
    messageId: v.id("messages"),
    storageId: v.id("_storage"),
  }).index("by_message", ["messageId"]),

  labels: defineTable({
    instanceId: v.id("instances"),
    organizationId: v.string(),
    // The ID from WhatsApp/Evolution, e.g., "1", "2", "3". This is the business key.
    labelId: v.string(),
    name: v.string(),
    // The color is represented as a number in the webhook.
    color: v.number(),
    // We use a soft delete pattern instead of removing the record.
    isDeleted: v.boolean(),
  })
    .index("by_instance", ["instanceId"])
    // Crucial index for finding a label by its business key to perform upserts.
    .index("by_instance_and_label_id", ["instanceId", "labelId"]),

  /**
   * A join table that represents the association of a label to a chat.
   * Populated by the 'labels.association' webhook.
   */
  labelAssociations: defineTable({
    instanceId: v.id("instances"),
    organizationId: v.string(),
    // The JID of the chat that is being labeled.
    chatJid: v.string(),
    // The business key of the label being applied.
    labelId: v.string(),
  })
    // Index to find all labels for a given chat.
    .index("by_instance_and_chat", ["instanceId", "chatJid"])
    // Index to find all chats that have a given label.
    .index("by_instance_and_label", ["instanceId", "labelId"]),

  // =================================================================
  // SECTION 3: LOGGING & AUDITING
  // =================================================================

  /**
   * A "firehose" table to store every raw webhook event from the Evolution API.
   * Invaluable for debugging and can be configured with a TTL.
   */
  events: defineTable({
    instanceName: v.string(),
    instanceId: v.optional(v.id("instances")),
    // Denormalized for easier querying without joining.
    organizationId: v.string(),
    eventType: v.string(),
    // The raw, unprocessed payload for auditing.
    payload: v.any(),
  }),

  agentThreads: defineTable({
    organizationId: v.string(),
    instanceId: v.id("instances"),
    chatJid: v.string(),
    moduleKey: v.string(), // e.g. "support"
    threadId: v.string(), // Convex Agent threadId (string)
  })
    .index("by_instance_chat_module", ["instanceId", "chatJid", "moduleKey"])
    .index("by_thread", ["threadId"]),

  autoResponderRules: defineTable({
    instanceId: v.id("instances"),
    respondToNewUnsavedOnly: v.optional(v.boolean()),
    respondToSavedOnly: v.optional(v.boolean()),
    respondToGroups: v.optional(v.boolean()),
    respondToDirect: v.optional(v.boolean()),
    excludeJids: v.optional(v.array(v.string())),
    includeJids: v.optional(v.array(v.string())),
  }).index("by_instance", ["instanceId"]),

  knowledgeBaseFiles: defineTable({
    instanceId: v.id("instances"),
    organizationId: v.string(),
    storageId: v.id("_storage"),
    fileName: v.string(),
    fileType: v.string(),
    fileSize: v.number(),
    // This key links the file to its entry in the RAG component
    ragEntryKey: v.string(),
    ragEntryId: v.string(),

  }).index("by_instance", ["instanceId"]),

  installedServices: defineTable({
    organizationId: v.string(),
    serviceName: v.string(),
    serviceStatus: v.string(),
    // ADDED: Type to distinguish in-house vs. composio
    type: v.optional(v.union(v.literal("composio"), v.literal("inhouse"))),
    instacesAccepted: v.optional(v.array(v.id("instances"))),
    composioUserId: v.optional(v.string()),
    authConfigId: v.optional(v.string()),
  })
    .index("by_org", ["organizationId"])
    .index("by_name", ["serviceName"]) // ADDED: Index for quick checks on serviceName
    .index("by_org_name", ["organizationId", "serviceName"]), // ADDED: Composite for install checks

  serviceGrants: defineTable({
    organizationId: v.string(),
    instanceId: v.id("instances"),
    serviceName: v.string(), // toolkit slug (UPPERCASE)
    allowedTools: v.optional(v.array(v.string())),
  })
    .index("by_org_instance", ["organizationId", "instanceId"])
    .index("by_org_service", ["organizationId", "serviceName"])
    .index("by_org_service_instance", [
      "organizationId",
      "serviceName",
      "instanceId",
    ]),

  uploadedContacts: defineTable({
    organizationId: v.string(),
    instanceId: v.id("instances"),
    phoneNumber: v.string(), // E.164 preferred (digits-only, normalized)
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    metadata: v.optional(v.any()),
  })
    .index("by_instance_phone", ["instanceId", "phoneNumber"])
    .index("by_org_instance", ["organizationId", "instanceId"]),

  contactGroups: defineTable({
    organizationId: v.string(),
    instanceId: v.id("instances"), // optional for org-wide groups
    name: v.string(),
    description: v.optional(v.string()),
    // Source indicates where the group came from (for UI hints)
    source: v.union(
      v.literal("whatsapp"), // auto from WA contacts upsert
      v.literal("uploaded"), // created by CSV imports
      v.literal("manual"), // created by users, arbitrary mixes
      v.literal("mixed") // mixed sources
    ),
    // ADDED: Soft-delete timestamp
    deletedAt: v.optional(v.number()),
    // ADDED: Quick count of members (updated via triggers or post-mutation)
    totalMembers: v.optional(v.number()),
  })
    .index("by_instance", ["instanceId"])
    .index("by_instance_name", ["instanceId", "name"]),

  groupMembers: defineTable({
    groupId: v.id("contactGroups"),
    // Either a WhatsApp JID or an uploadedContactId, never both.
    contactType: v.union(v.literal("whatsapp"), v.literal("uploaded")),
    jid: v.optional(v.string()), // For WhatsApp contacts
    uploadedContactId: v.optional(v.id("uploadedContacts")), // For uploaded contacts
    // ADDED: Soft-delete timestamp
    deletedAt: v.optional(v.number()),
  })
    .index("by_group", ["groupId"])
    // ADDED: Composite indexes for faster queries (e.g., search, move)
    .index("by_group_contact", ["groupId", "jid"])
    .index("by_group_uploaded", ["groupId", "uploadedContactId"]),

  scheduledTasks: defineTable({
    organizationId: v.string(),
    instanceId: v.id("instances"), // where messages will be sent from
    name: v.string(),
    status: v.union(
      v.literal("scheduled"),
      v.literal("paused"),
      v.literal("completed"),
      v.literal("cancelled")
    ),
    schedule: v.union(
      v.object({
        mode: v.literal("once"),
        runAt: v.number(), // ms epoch
        timezone: v.optional(v.string()),
      }),
      v.object({
        mode: v.literal("interval"),
        intervalMs: v.number(), // e.g., 15 * 60 * 1000
        endAt: v.optional(v.number()),
        maxRuns: v.optional(v.number()),
        timezone: v.optional(v.string()),
      })
      // Optional: add a "cron" mode later if you want to parse cron expressions.
    ),
    nextRunAt: v.number(),
    runCount: v.number(),
    lastRunAt: v.optional(v.number()),
    // Payloads currently support outbound sends and generic action calls
    payload: v.union(
      v.object({
        kind: v.literal("send_message"),
        message: v.object({
          type: v.union(
            v.literal("text"),
            v.literal("image"),
            v.literal("video"),
            v.literal("audio"),
            v.literal("document"),
            v.literal("sticker"),
            v.literal("location"),
            v.literal("contact"),
            v.literal("poll")
          ),
          content: v.any(),
          // Targets — one or both
          recipients: v.object({
            jids: v.optional(v.array(v.string())),
            groupIds: v.optional(v.array(v.id("contactGroups"))),
          }),
          quotedMessageId: v.optional(v.id("messages")),
        }),
      }),
      v.object({
        kind: v.literal("call_action"),
        actionName: v.string(), // you can extend this later
        args: v.any(),
      }),
      v.object({
        kind: v.literal("ai_broadcast"),
        instructions: v.string(), // user’s instruction, e.g., “remind team …”
        recipients: v.object({
          jids: v.optional(v.array(v.string())),
          groupIds: v.optional(v.array(v.id("contactGroups"))),
        }),
        // Optional hint; default "auto" lets planner decide (text vs poster)
        mode: v.optional(
          v.union(v.literal("auto"), v.literal("text"), v.literal("poster"))
        ),
      })
    ),
    createdByUserId: v.optional(v.string()), // for UI ownership
  })
    .index("by_next_run", ["nextRunAt"])
    .index("by_org_status", ["organizationId", "status"])
    .index("by_instance", ["instanceId"]),

  inhouseGrants: defineTable({
    organizationId: v.string(),
    instanceId: v.id("instances"),
    tools: v.array(v.string()), // e.g., ["fal_generate_image","fal_edit_image"]
  }).index("by_org_instance", ["organizationId", "instanceId"]),

  // =================================================================
  // SECTION 4: ASSIGNMENTS (INSTANCE ROSTERS WITHOUT PER-INSTANCE ROLES)
  // =================================================================
  instanceAssignments: defineTable({
    organizationId: v.string(),
    instanceId: v.id("instances"),
    userId: v.string(), // BetterAuth userId
    duty: v.union(
      v.literal("agent"),
      v.literal("escalation_handler"),
      v.literal("scheduler_operator")
    ),
    skills: v.optional(v.array(v.string())),
    notes: v.optional(v.string()),
    createdAt: v.optional(v.number()),
  })
    .index("by_org_instance", ["organizationId", "instanceId"]) // roster by instance
    .index("by_org_user", ["organizationId", "userId"]) // all assignments for a user
    .index("by_instance_duty", ["instanceId", "duty"]),

  escalations: defineTable({
    organizationId: v.string(),
    instanceId: v.id("instances"),
    chatJid: v.string(),
    status: v.union(
      v.literal("open"),
      v.literal("queued"),
      v.literal("resolved"),
      v.literal("closed")
    ),
    assignedTo: v.optional(v.string()),
    requestedBy: v.optional(v.string()),
    reason: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
    engagedAt: v.optional(v.number()),
    resolvedAt: v.optional(v.number()),
    lastAssignedAt: v.optional(v.number()),
  })
    .index("by_instance_chat_status", ["instanceId", "chatJid", "status"])
    .index("by_org_status", ["organizationId", "status"])
    .index("by_assignee_status", ["assignedTo", "status"]),
});
