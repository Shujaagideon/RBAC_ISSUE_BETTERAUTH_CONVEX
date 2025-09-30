"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, LogIn } from "lucide-react";
import { authClient } from "../../../lib/auth-client";
import { toast } from "sonner";

type SignInProps = {
  callbackUrl?: string;
  title?: string;
  subtitle?: string;
  className?: string;
  googleLabel?: string;
  githubLabel?: string;
};

export default function SignIn({
  callbackUrl = "/dashboard",
  title = "Welcome back",
  subtitle = "Sign in to continue",
  className,
  googleLabel = "Continue with Google",
  githubLabel = "Continue with GitHub",
}: SignInProps) {
  const [loading, setLoading] = React.useState<null | "google" | "github">(
    null
  );
  const [signingIn, setSigningIn] = React.useState<boolean>(false);
  const [isPasskeyDialogOpen, setIsPasskeyDialogOpen] =
    React.useState<boolean>(false);

  async function handleProvider(provider: "google" | "github") {
    try {
      setLoading(provider);
      await authClient.signIn.social({
        provider,
        callbackURL: callbackUrl,
      });
    } catch (err) {
      console.error(err);
      setLoading(null);
    }
  }

  async function handleSignInWithPasskey(email: string) {

    if (!email) return; // Don't proceed if the email is empty

    try {
      setSigningIn(true);
      // The authClient response might not have an error property,
      // it usually throws on failure. The catch block will handle it.
      await authClient.signIn.passkey({
        email,
        autoFill: true, // Conditional UI when available
      });
      toast.success("Passkey sign-in initiated. Check your device.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to start passkey sign-in");
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <>
      <main
        className={[
          "relative min-h-svh grid place-items-center overflow-hidden px-4",
          "bg-background text-foreground bg-noise",
        ].join(" ")}
      >

        <section
          aria-labelledby="signin-title"
          className={[
            "relative w-full max-w-sm md:max-w-md",
            "rounded-xl border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80",
            "shadow-lg ring-1 ring-border/60",
            "p-6 md:p-8",
            "transition-all duration-200 will-change-transform hover:shadow-xl",
            className ?? "",
          ].join(" ")}
          role="dialog"
          aria-modal="true"
        >
          <header className="mb-7">
            <div className="mb-3 inline-flex items-center gap-2 rounded-md bg-secondary/60 px-2.5 py-1 text-[11px] leading-4 text-secondary-foreground">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" />
              Secure Sign In
            </div>
            <h1
              id="signin-title"
              className="text-[22px] md:text-[26px] font-semibold tracking-[-0.01em] text-foreground"
              style={{ fontFeatureSettings: "'ss01' on, 'cv01' on" }}
            >
              {title}
            </h1>
            <p className="mt-1.5 text-[13px] leading-5 text-muted-foreground">
              {subtitle}
            </p>
          </header>

          <div className="space-y-3">
            {/* Google */}
            <Button
              type="button"
              variant="outline"
              className={[
                "w-full h-11 border-border/70 hover:border-border hover:bg-accent/40",
                "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                "active:translate-y-[0.5px]",
                "grid grid-cols-[auto,1fr] items-center gap-x-2.5 px-3",
              ].join(" ")}
              onClick={() => handleProvider("google")}
              aria-label={googleLabel}
              disabled={loading !== null || signingIn}
            >
              <span className="row-start-1 col-start-1 inline-flex items-center justify-center">
                {loading === "google" ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <GoogleG className="h-4.5 w-4.5" />
                )}
              </span>
              <span className="row-start-1 col-start-2 justify-self-center font-medium text-[14px]">
                {googleLabel}
              </span>
            </Button>

            {/* GitHub */}
            <Button
              type="button"
              variant="outline"
              className={[
                "w-full h-11 border-border/70 hover:border-border hover:bg-accent/40",
                "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                "active:translate-y-[0.5px]",
                "grid grid-cols-[auto,1fr] items-center gap-x-2.5 px-3",
              ].join(" ")}
              onClick={() => handleProvider("github")}
              aria-label={githubLabel}
              disabled={loading !== null || signingIn}
            >
              <span className="row-start-1 col-start-1 inline-flex items-center justify-center">
                {loading === "github" ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <GitHubMark className="h-5 w-5" />
                )}
              </span>
              <span className="row-start-1 col-start-2 justify-self-center font-medium text-[14px]">
                {githubLabel}
              </span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              className="w-full h-10" // Make it full width for consistency
              onClick={() => setIsPasskeyDialogOpen(true)} // Open the dialog
              disabled={loading !== null || signingIn}
            >
              {signingIn ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="mr-2 h-4 w-4" />
              )}
              Use a passkey to sign in
            </Button>
          </div>

          <div className="my-7">
            <Separator className="my-4" />
            <p className="text-center text-[11px] leading-5 text-muted-foreground">
              By continuing, you agree to our Terms and acknowledge our Privacy
              Policy.
            </p>
          </div>

          <footer className="mt-2 text-center">
            <p className="text-[11px] text-muted-foreground">
              Trouble signing in?{" "}
              <a href="/support" className="underline underline-offset-4">
                Contact support
              </a>
            </p>
          </footer>
        </section>
      </main>

      {/* The Dialog component for prompting email */}
      <EmailPromptDialog
        open={isPasskeyDialogOpen}
        onClose={() => setIsPasskeyDialogOpen(false)}
        onSubmit={handleSignInWithPasskey}
      />
    </>
  );
}

// --- Helper Components ---

// The dialog component for getting the user's email
interface EmailPromptDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (email: string) => void;
}

function EmailPromptDialog({
  open,
  onClose,
  onSubmit,
}: EmailPromptDialogProps) {
  const [email, setEmail] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault(); // Prevent form submission from reloading the page
    onSubmit(email.trim());
    setEmail(""); // Reset email field
    onClose(); // Close the dialog
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Sign in with Passkey</DialogTitle>
            <DialogDescription>
              Enter your account email to initiate passkey sign-in.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="">
              <Label htmlFor="email" className="text-right mb-3">
                Email
              </Label>
              <Input
                id="email"
                type="email" // Use type="email" for better validation
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="col-span-3"
                placeholder="name@example.com"
                required // Make the field required
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Continue</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Official “G” mark constructed for clarity at small sizes.
 */
function GoogleG({ className }: { className?: string }) {
  // ... (SVG code remains the same)
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      focusable="false"
    >
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.7-5.4 3.7-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.7-2.7C16.7 2.6 14.5 1.5 12 1.5 6.8 1.5 2.6 5.7 2.6 11S6.8 20.5 12 20.5c5.6 0 9.3-3.9 9.3-9.4 0-.6-.1-1-.1-1H12z"
      />
      <path
        fill="#34A853"
        d="M3.1 7.3 6.1 9.5C7 7.1 9.3 5.6 12 5.6c1.9 0 3.2.8 3.9 1.5l2.7-2.7C16.7 2.6 14.5 1.5 12 1.5 8.3 1.5 5.2 3.6 3.1 7.3z"
        opacity=".9"
      />
      <path
        fill="#FBBC05"
        d="M12 22.5c3.3 0 6.1-1.1 8.1-3l-3.1-2.4c-1 .7-2.4 1.2-5 1.2-2.7 0-4.9-1.5-5.8-3.9l-3 2.2c2 3.7 5.1 5.9 8.8 5.9z"
        opacity=".95"
      />
      <path
        fill="#4285F4"
        d="M21.3 11.1c0-.6-.1-1-.1-1H12v3.9h5.4c-.2 1.3-1.6 3.7-5.4 3.7-2.7 0-5-1.8-5.8-4.2l-3 2.2c1.5 3 4.7 5.8 8.8 5.8 5.6 0 9.3-3.9 9.3-9.4z"
      />
    </svg>
  );
}

/**
 * GitHub octocat mark (monochrome).
 */
function GitHubMark({ className }: { className?: string }) {
  // ... (SVG code remains the same)
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
      focusable="false"
    >
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.42c.58.11.8-.25.8-.56v-2.01c-3.26.71-3.95-1.39-3.95-1.39-.53-1.36-1.29-1.72-1.29-1.72-1.06-.72.08-.71.08-.71 1.18.08 1.81 1.22 1.81 1.22 1.04 1.8 2.72 1.28 3.38.98.11-.76.41-1.28.75-1.58-2.6-.3-5.33-1.3-5.33-5.78 0-1.28.46-2.33 1.22-3.15-.12-.3-.53-1.5.12-3.12 0 0 1-.32 3.3 1.2a11.37 11.37 0 0 1 6 0c2.3-1.52 3.3-1.2 3.3-1.2.66 1.62.24 2.82.12 3.12.76.82 1.22 1.87 1.22 3.15 0 4.49-2.74 5.48-5.36 5.77.42.36.8 1.06.8 2.15v3.19c0 .31.21.68.81.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}