"use client";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { authClient } from "../../../../lib/auth-client";
import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useConvexAuth,
} from "convex/react";
import Link from "next/link";

import { FancyLoader } from "@/components/LoadingIndicator";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, X, LogIn } from "lucide-react";
import SignIn from "@/app/SignIn/page";

type Invitation = {
  id: string;
  organizationId: string;
  email: string;
  role: "member" | "admin" | "owner";
  status: "pending" | "accepted" | "declined" | "canceled" | "expired";
  inviterId: string;
  expiresAt: Date;
  teamId?: string;
};

export function InviteClientPage({
  organizationSlug,
}: {
  organizationSlug: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const orgName = searchParams.get("orgNm");
  const inviterName = searchParams.get("invtrNm");

  // This hook from Convex is the source of truth for the connection's auth state.
  const { isAuthenticated, isLoading: authIsLoading } = useConvexAuth();

  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const invitationId = searchParams.get("invite");
  
  console.log(invitationId, orgName, inviterName)
  useEffect(() => {

    if (!invitationId) {
      setError(
        "No invitation ID was found in the URL. Please check the link and try again."
      );
      setIsLoading(false);
      return;
    }

    async function fetchInvitationAndDetails() {
      setIsLoading(true);
      setError(null);
      try {
        // Step 1: Fetch the core, flat invitation data.
        const { data: inviteData, error: inviteError } =
          await authClient.organization.getInvitation({
            query: { id: invitationId! },
          });


        if (inviteError) throw inviteError;
        if (!inviteData)
          throw new Error(
            "Invitation not found. It may have expired or been revoked."
          );

        setInvitation(inviteData as Invitation);

      } catch (e: any) {
        setError(e.message ?? "Could not retrieve invitation details.");
      } finally {
        setIsLoading(false);
      }
    }

    fetchInvitationAndDetails();
  }, [searchParams]);

  const handleResponse = async (action: "accept" | "decline") => {
    if (!invitation || !isAuthenticated) {
      toast.error("You must be signed in to respond to an invitation.");
      return;
    }

    setIsProcessing(true);
    const toastId = toast.loading(
      `${action === "accept" ? "Accepting" : "Declining"} invitation...`
    );

    try {
      const { error } =
        action === "accept"
          ? await authClient.organization.acceptInvitation({
              invitationId: invitation.id,
            })
          : await authClient.organization.rejectInvitation({
              invitationId: invitation.id,
            });

      if (error) throw error;

      toast.success(
        `Invitation ${action === "accept" ? "accepted" : "declined"} successfully!`,
        { id: toastId }
      );
      router.push("/dashboard");
    } catch (e: any) {
      // This will now be prevented, but is good fallback error handling
      if (e.message?.includes("Not authenticated")) {
        toast.error(
          "Your session is still being verified. Please wait a moment and try again.",
          { id: toastId }
        );
      } else {
        toast.error(e.message ?? `Failed to ${action} invitation.`, {
          id: toastId,
        });
      }
    } finally {
      setIsProcessing(false);
    }
  };

  // The full URL of the current page, to be used as the callback after signing in.
  const callbackUrl = `${pathname}?${searchParams.toString()}`;

  // Top-level loading state for initially fetching the invitation details.
  if (isLoading) {
    return <FancyLoader fullscreen label="Loading invitation..." />;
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
        <main className="min-h-svh grid place-items-center bg-noise p-4">
          <Card className="w-full max-w-md shadow-lg">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">
                {error ? "An Error Occurred" : `You're Invited!`}
              </CardTitle>
              {invitation && !error && (
                <CardDescription>
                  Join the{" "}
                  <span className="font-bold text-primary">
                    {orgName}
                  </span>{" "}
                  organization
                </CardDescription>
              )}
            </CardHeader>
            <CardContent>
              {error ? (
                <div className="text-center text-destructive">
                  <p>{error}</p>
                </div>
              ) : !invitation ? (
                <div className="text-center text-muted-foreground">
                  <p>Could not load invitation details.</p>
                </div>
              ) : (
                <div className="text-center space-y-4">
                  <div className="p-4 border bg-muted/50 rounded-md text-sm text-muted-foreground mt-4">
                    <p>
                      You have been invited by {inviterName} to join {orgName}.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
            <CardFooter className="flex flex-col gap-3">
              {invitation && !error && (
                <div className="flex w-full gap-3 justify-center">
                  <Button
                    variant="outline"
                    className="w-1/2"
                    onClick={() => handleResponse("decline")}
                    // Disable buttons if an action is already processing OR if auth is still loading.
                    disabled={isProcessing || authIsLoading}
                  >
                    <X className="mr-2 h-4 w-4" /> Decline
                  </Button>
                  <Button
                    className="w-1/2"
                    onClick={() => handleResponse("accept")}
                    disabled={isProcessing || authIsLoading}
                  >
                    <Check className="mr-2 h-4 w-4" /> Accept Invitation
                  </Button>
                </div>
              )}
              <Button variant="link" size="sm" asChild>
                <Link href="/dashboard">Go to Dashboard</Link>
              </Button>
            </CardFooter>
          </Card>
        </main>
      </Authenticated>
      <Unauthenticated>
        <SignIn
          callbackUrl={callbackUrl}
          title={`Welcome to ${orgName}`}
          subtitle="sign in to accept invitation"
        />
      </Unauthenticated>
    </>
  );
}
