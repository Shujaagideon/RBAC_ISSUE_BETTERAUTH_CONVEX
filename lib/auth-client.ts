import { createAuthClient } from "better-auth/react";
import { convexClient } from "@convex-dev/better-auth/client/plugins";
import {
  apiKeyClient,
  organizationClient,
  passkeyClient,
} from "better-auth/client/plugins";
import { polarClient } from "@polar-sh/better-auth";

export const authClient = createAuthClient({
  plugins: [
    convexClient(),
    organizationClient({
      teams: {
        enabled: true,
      },
      // Enable on the client to get access to dynamic role functions
      dynamicAccessControl: {
        enabled: true,
      },
    }),
    passkeyClient(),
    apiKeyClient(),
    // polarClient(),
  ],
});