"use client";

import { useState, Suspense, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { KeyRound, Loader2, Lock, Mail, Shield, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { recordPortalLoginAction } from "@/app/actions/portal-login";
import { avisarNuevoRegistroAction } from "@/app/actions/avisar-registro";
import {
  forgotPasswordHref,
  googleAuthErrorMessage,
  isGoogleAuthEnabled,
} from "@/lib/auth/password-recovery";
import { authEmailCallbackUrl } from "@/lib/app-url";
import { getBrand } from "@/lib/brand";
import { JAC_LOGIN_HERO_POSTER, JAC_LOGIN_HERO_VIDEO } from "@/lib/brand/jac-photos";
import { JacHeroVideo } from "@/components/jac/jac-hero-video";

type AccountType = "taller" | "dueno";

function DuotoneIcon({
  children,
  bg,
  fg,
}: {
  children: ReactNode;
  bg: string;
  fg: string;
}) {
  return (
    <span className="jac-icon-duotone" style={{ backgroundColor: bg, color: fg }}>
      {children}
    </span>
  );
}

function JacLoginForm() {
  const brand = getBrand();
  const copy = brand.copy.loginScreen;
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirectTo");
  const errorParam = searchParams.get("error");
  const modeParam = searchParams.get("mode");

  const [accountType, setAccountType] = useState<AccountType>(() =>
    redirectParam?.startsWith("/app") ? "dueno" : "dueno"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"login" | "signup">(
    modeParam === "signup" ? "signup" : "login"
  );
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(
    errorParam ? { type: "error", text: copy.authError } : null
  );

  const effectiveRedirect =
    redirectParam ?? (accountType === "dueno" ? "/app" : "/portales");

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const supabase = createClient();
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await recordPortalLoginAction(effectiveRedirect);
        window.location.href = effectiveRedirect;
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: authEmailCallbackUrl(effectiveRedirect) },
        });
        if (error) throw error;
        void avisarNuevoRegistroAction({ email, origen: "jac" }).catch(() => {
          /* soft-fail: no bloquear UI */
        });
        setMessage({ type: "success", text: copy.signupSuccess });
        setMode("login");
      }
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : copy.authError,
      });
    }
    setLoading(false);
  };

  const handleOAuth = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(effectiveRedirect)}&logLogin=1`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callbackUrl },
      });
      if (error) throw error;
    } catch (err) {
      setMessage({
        type: "error",
        text: googleAuthErrorMessage(
          err instanceof Error ? err.message : copy.authError
        ),
      });
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#f3f4f8] text-[#1c1c22]">
      <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col px-5 pb-10 pt-[max(1.25rem,env(safe-area-inset-top))] lg:grid lg:max-w-[1120px] lg:grid-cols-2 lg:items-center lg:gap-x-16 lg:gap-y-8 lg:px-12 lg:py-10">
        <header className="flex items-center justify-between lg:col-span-2">
          <Image
            src={brand.assets.logoOnLight}
            alt={brand.copy.name}
            width={140}
            height={32}
            className="h-8 w-auto"
            priority
          />
          <span className="jac-taller-pill">{copy.badge}</span>
        </header>

        <section className="mt-5 lg:mt-0">
          <JacHeroVideo
            src={JAC_LOGIN_HERO_VIDEO}
            poster={JAC_LOGIN_HERO_POSTER}
            title={copy.videoAria ?? copy.title}
          />
          <div className="mt-5 flex items-start gap-3">
            <DuotoneIcon bg="#e6f6ec" fg="#1f8a4c">
              <Shield className="h-4 w-4" strokeWidth={2.2} />
            </DuotoneIcon>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6a6a74]">
                {copy.authorizedEyebrow}
              </p>
              <p className="jac-title mt-1 text-[18px] leading-snug text-[#1c1c22]">
                {copy.authorizedLine}
              </p>
            </div>
          </div>
        </section>

        <section className="mt-6 lg:mt-0">
          <div className="jac-login-sep mb-6 lg:hidden" />
          <h1 className="jac-title text-[28px] leading-tight text-[#1c1c22]">{copy.title}</h1>
          <p className="mt-2 text-[15px] leading-snug text-[#5b5b66]">{copy.subtitle}</p>

          <div className="mt-5 flex gap-3">
            <button
              type="button"
              data-active={accountType === "dueno"}
              onClick={() => setAccountType("dueno")}
              className="jac-role"
            >
              <DuotoneIcon bg="#e8eefe" fg="#3b5bdb">
                <User className="h-4 w-4" strokeWidth={2.2} />
              </DuotoneIcon>
              <span>
                <span className="block text-[14px] font-semibold text-[#1c1c22]">
                  {copy.ownerTab}
                </span>
                <span className="mt-0.5 block text-[12px] text-[#6a6a74]">{copy.ownerHint}</span>
              </span>
            </button>
            <button
              type="button"
              data-active={accountType === "taller"}
              onClick={() => setAccountType("taller")}
              className="jac-role"
            >
              <DuotoneIcon bg="#fff3d8" fg="#c48412">
                <KeyRound className="h-4 w-4" strokeWidth={2.2} />
              </DuotoneIcon>
              <span>
                <span className="block text-[14px] font-semibold text-[#1c1c22]">
                  {copy.workshopTab}
                </span>
                <span className="mt-0.5 block text-[12px] text-[#6a6a74]">
                  {copy.workshopHint}
                </span>
              </span>
            </button>
          </div>

          {message && (
            <p
              className={`mt-4 rounded-[18px] px-4 py-3 text-sm ${
                message.type === "error" ? "jac-alert" : "bg-[#e6f6ec] text-[#1f8a4c]"
              }`}
            >
              {message.text}
            </p>
          )}

          <form onSubmit={handleEmailAuth} className="mt-5 space-y-3">
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-[#6a6a74]">
                {copy.emailLabel}
              </span>
              <span className="relative block">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
                  <DuotoneIcon bg="#e8eefe" fg="#3b5bdb">
                    <Mail className="h-4 w-4" strokeWidth={2.2} />
                  </DuotoneIcon>
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="jac-input jac-login-input"
                  autoComplete="email"
                />
              </span>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-[#6a6a74]">
                {copy.passwordLabel}
              </span>
              <span className="relative block">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
                  <DuotoneIcon bg="#eee8fe" fg="#5b3fd6">
                    <Lock className="h-4 w-4" strokeWidth={2.2} />
                  </DuotoneIcon>
                </span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="jac-input jac-login-input"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                />
              </span>
            </label>

            {mode === "login" && (
              <div className="text-right">
                <Link
                  href={forgotPasswordHref(effectiveRedirect)}
                  className="text-[13px] font-medium text-[#5b5b66]"
                >
                  {copy.forgot}
                </Link>
              </div>
            )}

            <button type="submit" disabled={loading} className="jac-btn mt-1">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {mode === "login" ? copy.submit : copy.signup}
            </button>
          </form>

          <button
            type="button"
            onClick={() => setMode(mode === "login" ? "signup" : "login")}
            className="mt-4 w-full text-center text-[14px] font-semibold text-[#1c1c22]"
          >
            {mode === "login" ? copy.signup : copy.signin}
          </button>

          {isGoogleAuthEnabled() && (
            <button
              type="button"
              onClick={handleOAuth}
              disabled={loading}
              className="mt-4 flex h-[52px] w-full items-center justify-center rounded-2xl border border-[#e6e7ee] bg-white text-[14px] font-semibold"
            >
              {copy.google}
            </button>
          )}
        </section>
      </div>
    </div>
  );
}

export function JacLogin() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#f3f4f8]" />}>
      <JacLoginForm />
    </Suspense>
  );
}
