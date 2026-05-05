"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { authApi } from "@/lib/api";
import { SiteHeader } from "@/components/shared/site-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";

type AuthMode = "password" | "otp" | "reset";

function LoginPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const nextPath = searchParams.get("next") || "/dashboard";

  const [mode, setMode] = useState<AuthMode>("password");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const trimmedIdentifier = identifier.trim();
  const trimmedResetEmail = resetEmail.trim();

  const bootstrapSession = async () => {
    await queryClient.invalidateQueries({ queryKey: ["auth"] });
    router.push(nextPath);
  };

  const passwordLoginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: bootstrapSession,
    onError(error) {
      setStatusMessage(error instanceof Error ? error.message : "Login failed.");
    },
  });

  const requestOtpMutation = useMutation({
    mutationFn: authApi.requestLoginOtp,
    onSuccess(result) {
      setStatusMessage(`OTP sent. It expires in ${result.ttlMinutes} minutes.`);
    },
    onError(error) {
      setStatusMessage(error instanceof Error ? error.message : "Could not send OTP.");
    },
  });

  const verifyOtpMutation = useMutation({
    mutationFn: authApi.verifyLoginOtp,
    onSuccess: bootstrapSession,
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "OTP verification failed.",
      );
    },
  });

  const requestResetMutation = useMutation({
    mutationFn: authApi.requestPasswordResetOtp,
    onSuccess(result) {
      setStatusMessage(
        `Password reset OTP sent. It expires in ${result.ttlMinutes} minutes.`,
      );
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not send a password reset OTP.",
      );
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: authApi.resetPassword,
    onSuccess() {
      setMode("password");
      setIdentifier(resetEmail);
      setPassword("");
      setResetCode("");
      setNewPassword("");
      setStatusMessage("Password reset complete. You can sign in now.");
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Password reset failed.",
      );
    },
  });

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#E9E6D6_0%,#F8F6EF_42%,#FAF8F2_100%)]">
      <SiteHeader />

      <main
        className="mx-auto max-w-xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
        data-testid="login-page"
      >
        <Panel className="rounded-[34px]">
          <div className="text-center">
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
              Votege access
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-[-0.05em] text-slate-950">
              Sign in
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              {nextPath === "/dashboard"
                ? "Access your workspace."
                : `Continue to ${nextPath}.`}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2 rounded-full bg-[#F3F1E8] p-1">
            {[
              ["password", "Password"],
              ["otp", "OTP"],
              ["reset", "Reset"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setMode(value as AuthMode);
                  setStatusMessage(null);
                  if (value === "reset" && trimmedIdentifier.includes("@") && !resetEmail) {
                    setResetEmail(trimmedIdentifier);
                  }
                }}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  mode === value
                    ? "bg-[#5F673D] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === "password" ? (
            <form
              className="mt-6 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                setStatusMessage(null);
                passwordLoginMutation.mutate({
                  identifier: trimmedIdentifier,
                  password,
                });
              }}
            >
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  Email or username
                </label>
                <Input
                  value={identifier}
                  onChange={(event) => setIdentifier(event.target.value)}
                  placeholder="owner@omovote.local"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  Password
                </label>
                <Input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  required
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={passwordLoginMutation.isPending || !trimmedIdentifier || !password}
              >
                {passwordLoginMutation.isPending ? "Signing in..." : "Sign in"}
              </Button>
            </form>
          ) : null}

          {mode === "otp" ? (
            <div className="mt-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  Email or username
                </label>
                <Input
                  value={identifier}
                  onChange={(event) => setIdentifier(event.target.value)}
                  placeholder="owner@omovote.local"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                <Input
                  value={otpCode}
                  onChange={(event) => setOtpCode(event.target.value)}
                  placeholder="Enter OTP"
                />
                <Button
                  variant="secondary"
                  onClick={() => {
                    setStatusMessage(null);
                    requestOtpMutation.mutate({ identifier: trimmedIdentifier });
                  }}
                  disabled={requestOtpMutation.isPending || !trimmedIdentifier}
                >
                  {requestOtpMutation.isPending ? "Sending..." : "Send OTP"}
                </Button>
              </div>

              <Button
                className="w-full"
                onClick={() => {
                  setStatusMessage(null);
                  verifyOtpMutation.mutate({
                    identifier: trimmedIdentifier,
                    code: otpCode.trim(),
                  });
                }}
                disabled={verifyOtpMutation.isPending || !trimmedIdentifier || !otpCode.trim()}
              >
                {verifyOtpMutation.isPending ? "Verifying..." : "Verify OTP"}
              </Button>
            </div>
          ) : null}

          {mode === "reset" ? (
            <div className="mt-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  Email
                </label>
                <Input
                  type="email"
                  value={resetEmail}
                  onChange={(event) => setResetEmail(event.target.value)}
                  placeholder="owner@omovote.local"
                />
              </div>

              <Button
                variant="secondary"
                className="w-full"
                onClick={() => {
                  setStatusMessage(null);
                  requestResetMutation.mutate({ email: trimmedResetEmail });
                }}
                disabled={requestResetMutation.isPending || !trimmedResetEmail}
              >
                {requestResetMutation.isPending ? "Sending..." : "Send reset OTP"}
              </Button>

              <div className="grid gap-4">
                <Input
                  value={resetCode}
                  onChange={(event) => setResetCode(event.target.value)}
                  placeholder="Reset code"
                />
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="New password"
                />
              </div>

              <Button
                className="w-full"
                onClick={() => {
                  setStatusMessage(null);
                  resetPasswordMutation.mutate({
                    email: trimmedResetEmail,
                    code: resetCode.trim(),
                    newPassword,
                  });
                }}
                disabled={
                  resetPasswordMutation.isPending ||
                  !trimmedResetEmail ||
                  !resetCode.trim() ||
                  !newPassword
                }
              >
                {resetPasswordMutation.isPending ? "Resetting..." : "Reset password"}
              </Button>
            </div>
          ) : null}

          {statusMessage ? (
            <div className="mt-5 rounded-2xl bg-[#F3F1E8] px-4 py-3 text-sm text-slate-700">
              {statusMessage}
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="text-slate-500">
              Need an account?{" "}
              <Link href="/register" className="font-semibold text-[#5F673D]">
                Create one here
              </Link>
              .
            </p>

            <Link href="/competitions" className="font-semibold text-[#5F673D]">
              Browse competitions
            </Link>
          </div>
        </Panel>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[linear-gradient(180deg,#E9E6D6_0%,#F8F6EF_42%,#FAF8F2_100%)]">
          <SiteHeader />
          <main className="mx-auto max-w-xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <Panel className="rounded-[34px]">
              <div className="text-sm text-slate-500">Loading sign-in flow...</div>
            </Panel>
          </main>
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}
