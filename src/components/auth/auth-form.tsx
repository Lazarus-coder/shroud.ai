"use client";

import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { startTransition, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AuthMode = "sign-in" | "sign-up";

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const submitLabel = mode === "sign-in" ? "Enter the studio" : "Create account";

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsPending(true);

    startTransition(() => {
      void (async () => {
        try {
          if (mode === "sign-up") {
            const registerResponse = await fetch("/api/auth/register", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ name, email, password }),
            });

            const registerData = await registerResponse.json().catch(() => ({}));

            if (!registerResponse.ok) {
              throw new Error(registerData.error ?? "Unable to create your account.");
            }
          }

          const signInResponse = await signIn("credentials", {
            email,
            password,
            redirect: false,
            redirectTo: "/projects",
          });

          if (!signInResponse?.ok) {
            throw new Error(
              signInResponse?.error === "CredentialsSignin"
                ? "That email and password combination was not accepted."
                : signInResponse?.error ?? "Unable to sign in right now.",
            );
          }

          toast.success(mode === "sign-in" ? "Welcome back." : "Account created.");
          router.push(signInResponse.url ?? "/projects");
          router.refresh();
        } catch (submitError) {
          const message =
            submitError instanceof Error
              ? submitError.message
              : "Something went wrong while submitting the form.";
          setError(message);
          toast.error(message);
        } finally {
          setIsPending(false);
        }
      })();
    });
  }

  return (
    <Card className="border-border/60 bg-card/85 shadow-2xl backdrop-blur">
      <CardHeader>
        <CardTitle className="font-heading text-3xl">
          {mode === "sign-in" ? "Return to your draft room" : "Open a new studio"}
        </CardTitle>
        <CardDescription className="text-sm leading-6">
          {mode === "sign-in"
            ? "Pick up your canon, your outlines, and the next chapter right where you left them."
            : "Create an account to store projects, chapter state, continuity warnings, and exports in one place."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-5" onSubmit={handleSubmit}>
          {mode === "sign-up" ? (
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Avery Sterling"
                required
              />
            </div>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="writer@example.com"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
              required
            />
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button
            type="submit"
            className="w-full"
            disabled={isPending}
          >
            {isPending ? "Working..." : submitLabel}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
