"use client";

import { localDevLink } from "@/lib/dev-link";
import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import FediverseLogin, { FediverseServersNote } from "@/components/fediverse-login";
import BlueskyLogin from "@/components/bluesky-login";
import { useSessionPoll, useIsPwa } from "@/hooks/use-session-poll";
import { HandoffCodeNote } from "@/components/handoff-code-note";
import { rememberReturnTo } from "@/lib/return-to";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth_denied: "Authorization was denied. You can try again or use email sign-in.",
  oauth_failed: "Mastodon sign-in failed. Please try again.",
  missing_params: "Something went wrong with the redirect. Please try again.",
  server_error: "Server error. Please try again later.",
};

type LoginStep = "enter_email" | "check_email";

function InkwellLogo() {
  return (
    <Link href="/" className="flex items-center gap-2 group" aria-label="Inkwell home">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
        className="transition-transform group-hover:-rotate-6"
        style={{ color: "var(--accent)" }} aria-hidden="true">
        <path d="M17.5 2.5L21.5 6.5L10 18H6V14L17.5 2.5Z" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M14 6L18 10" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/>
        <path d="M6 18L2.5 21.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeOpacity="0.5"/>
      </svg>
      <span className="text-xl font-semibold tracking-tight"
        style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}>
        inkwell
      </span>
    </Link>
  );
}

function EnterEmailStep({
  onSubmit,
}: {
  onSubmit: (email: string, devLink?: string, loginSessionId?: string, handoffCode?: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noAccount, setNoAccount] = useState(false);
  // The app store review account signs in with a code instead of an email
  // (the API answers code_login for that one address).
  const [codeLogin, setCodeLogin] = useState(false);
  const [code, setCode] = useState("");

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/review-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: code.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        window.location.href = data.destination ?? "/feed";
        return;
      }
      setError(data.error ?? "That code isn't right.");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError(null);
    setNoAccount(false);

    try {
      // Read invite cookie if present (for users arriving via invite link)
      const inviteParams: Record<string, string> = {};
      try {
        const cookieStr = document.cookie
          .split("; ")
          .find((c) => c.startsWith("inkwell_invite="));
        if (cookieStr) {
          const parsed = JSON.parse(decodeURIComponent(cookieStr.split("=")[1]));
          if (parsed.type === "code") inviteParams.invite_code = parsed.value;
          if (parsed.type === "token") inviteParams.invite_token = parsed.value;
        }
      } catch {
        // Ignore malformed cookie
      }

      const res = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), ...inviteParams }),
      });

      const data = await res.json();

      if (res.status === 422) {
        setNoAccount(true);
        return;
      }

      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      if (data.code_login) {
        setCodeLogin(true);
        return;
      }

      onSubmit(email.trim(), localDevLink(data.dev_magic_link), data.login_session_id, data.handoff_code);
    } catch {
      setError("Could not reach the server. Is the API running?");
    } finally {
      setLoading(false);
    }
  };

  if (codeLogin) {
    return (
      <form onSubmit={handleCodeSubmit} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="review-code" className="text-sm font-medium" style={{ color: "var(--foreground)" }}>
            Access code for {email.trim()}
          </label>
          <input
            id="review-code"
            type="password"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            autoFocus
            autoComplete="one-time-code"
            className="rounded-xl border px-4 py-3 text-base focus:outline-none focus:ring-2 transition-colors"
            style={{ borderColor: "var(--border)", background: "var(--surface)", color: "var(--foreground)" }}
          />
        </div>
        {error && (
          <p className="text-sm rounded-lg px-3 py-2" style={{ background: "var(--danger-light, #fef2f2)", color: "var(--danger, #dc2626)" }}>
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={loading || !code.trim()}
          className="rounded-xl py-3 text-base font-medium transition-opacity disabled:opacity-60"
          style={{ background: "var(--accent)", color: "#fff" }}
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
        <button
          type="button"
          onClick={() => {
            setCodeLogin(false);
            setCode("");
            setError(null);
          }}
          className="text-sm underline underline-offset-2"
          style={{ color: "var(--muted)" }}
        >
          Use a different email
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-medium"
          style={{ color: "var(--foreground)" }}>
          Email address
        </label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (noAccount) setNoAccount(false);
          }}
          placeholder="you@example.com"
          required
          autoFocus
          autoComplete="email"
          className="rounded-xl border px-4 py-3 text-base focus:outline-none focus:ring-2 transition-colors"
          style={{ borderColor: "var(--border)", background: "var(--surface)", color: "var(--foreground)" }}
        />
      </div>

      {noAccount && (
        <div className="rounded-xl border p-4 text-sm"
          style={{ borderColor: "var(--accent)", background: "var(--accent-light)" }}>
          <p style={{ color: "var(--foreground)" }}>
            No account found for that email.{" "}
            <Link href="/get-started" className="font-medium underline underline-offset-2"
              style={{ color: "var(--accent)" }}>
              Create one here
            </Link>
          </p>
        </div>
      )}

      {error && (
        <p className="text-sm rounded-lg px-3 py-2" style={{ background: "var(--danger-light, #fef2f2)", color: "var(--danger, #dc2626)" }}>
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading || !email.trim()}
        className="rounded-xl py-3 text-base font-medium transition-opacity disabled:opacity-60"
        style={{ background: "var(--accent)", color: "#fff" }}
      >
        {loading ? "Sending..." : "Send magic link"}
      </button>

      <p className="text-xs text-center leading-relaxed" style={{ color: "var(--muted)" }}>
        We&apos;ll send a one-click sign-in link to your email — no password needed.
      </p>
    </form>
  );
}

function CheckEmailStep({
  email,
  devLink,
  loginSessionId: initialLoginSessionId,
  handoffCode: initialHandoffCode,
  onReset,
}: {
  email: string;
  devLink?: string;
  loginSessionId?: string;
  handoffCode?: string;
  onReset: () => void;
}) {
  // A resend issues a new link with a new handoff, so follow the latest one.
  const [loginSessionId, setLoginSessionId] = useState(initialLoginSessionId);
  const [handoffCode, setHandoffCode] = useState(initialHandoffCode);
  const [resent, setResent] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendError, setResendError] = useState("");
  const [manualCheckFailed, setManualCheckFailed] = useState(false);
  const isPwa = useIsPwa();
  const { status, destination, awaitingCode, manualCheck } = useSessionPoll(true, loginSessionId);

  // Auto-redirect when session is detected (cookie shared from browser/other tab)
  useEffect(() => {
    if (status === "found") {
      window.location.href = destination;
    }
  }, [status, destination]);

  // res.ok was never checked, so "Sent!" appeared even when the resend was
  // rate-limited or failed to send — leaving the user waiting on mail that was
  // never going to arrive.
  const handleResend = async () => {
    setResending(true);
    setResendError("");
    try {
      const res = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (res.ok) {
        try {
          const data = await res.json();
          if (data?.login_session_id) setLoginSessionId(data.login_session_id);
          if (data?.handoff_code) setHandoffCode(data.handoff_code);
        } catch {
          // keep the previous handoff
        }
        setResent(true);
        setTimeout(() => setResent(false), 4000);
      } else if (res.status === 429) {
        setResendError("Please wait a moment before requesting another link.");
      } else {
        let message = "We couldn't resend the email. Please try again.";
        try {
          const data = await res.json();
          if (data?.error) message = data.error;
        } catch {
          // Non-JSON response — keep the generic message.
        }
        setResendError(message);
      }
    } catch {
      setResendError("Could not reach the server. Please try again.");
    } finally {
      setResending(false);
    }
  };

  const handleManualCheck = async () => {
    setManualCheckFailed(false);
    const found = await manualCheck();
    if (!found) {
      setManualCheckFailed(true);
      setTimeout(() => setManualCheckFailed(false), 4000);
    }
    // If found, the useEffect above handles redirect
  };

  if (status === "found") {
    return (
      <div className="flex flex-col gap-4 text-center py-4">
        <div className="mx-auto w-16 h-16 rounded-2xl flex items-center justify-center"
          style={{ background: "var(--accent-light)" }} aria-hidden="true">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            style={{ color: "var(--accent)" }}>
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <p className="text-sm font-medium" style={{ color: "var(--accent)" }}>
          Signed in! Redirecting...
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 text-center">
      <div className="mx-auto w-16 h-16 rounded-2xl flex items-center justify-center"
        style={{ background: "var(--accent-light)" }} aria-hidden="true">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          style={{ color: "var(--accent)" }}>
          <rect x="2" y="4" width="20" height="16" rx="2"/>
          <path d="M2 7l10 7 10-7"/>
        </svg>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-1"
          style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}>
          Check your inbox
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
          We sent a magic link to{" "}
          <strong style={{ color: "var(--foreground)" }}>{email}</strong>.
          <br />Click the link in the email to sign in.
        </p>
        {isPwa && (
          <p className="text-xs mt-2 leading-relaxed" style={{ color: "var(--accent)" }}>
            After clicking the link in your email, return here — you&apos;ll be signed in automatically.
          </p>
        )}
      </div>

      {status === "polling" && (
        <p className="text-xs flex items-center justify-center gap-1.5" style={{ color: "var(--muted)" }}>
          <span className="inline-flex gap-0.5">
            <span className="animate-pulse">.</span>
            <span className="animate-pulse" style={{ animationDelay: "0.2s" }}>.</span>
            <span className="animate-pulse" style={{ animationDelay: "0.4s" }}>.</span>
          </span>
          Waiting for sign-in
        </p>
      )}

      <HandoffCodeNote code={handoffCode} awaiting={awaitingCode} />

      {devLink && (
        <div className="rounded-xl border p-4 text-left"
          style={{ borderColor: "var(--accent)", background: "var(--accent-light)" }}>
          <p className="text-xs font-medium mb-2" style={{ color: "var(--accent)" }}>
            Dev mode — click to sign in instantly:
          </p>
          <a
            href={devLink}
            className="text-xs break-all underline"
            style={{ color: "var(--accent)" }}
          >
            {devLink}
          </a>
        </div>
      )}

      <button
        type="button"
        onClick={handleManualCheck}
        className="rounded-xl py-2.5 text-sm font-medium border transition-colors"
        style={{
          borderColor: manualCheckFailed ? "var(--danger, #dc2626)" : "var(--border)",
          color: manualCheckFailed ? "var(--danger, #dc2626)" : "var(--foreground)",
          background: "var(--surface)",
        }}
      >
        {manualCheckFailed ? "Not signed in yet — try again after clicking the link" : "I\u2019ve clicked the link"}
      </button>

      <p className="text-xs" style={{ color: "var(--muted)" }}>
        Didn&apos;t get it? Check your spam folder, or{" "}
        <button
          type="button"
          onClick={handleResend}
          disabled={resending}
          className="underline underline-offset-2 transition-colors"
          style={{ color: resent ? "var(--success)" : "var(--accent)" }}
        >
          {resending ? "Sending..." : resent ? "Sent!" : "resend the link"}
        </button>
        .
      </p>

      {resendError && (
        <p className="text-xs" style={{ color: "var(--danger)" }}>
          {resendError}
        </p>
      )}

      <button type="button" onClick={onReset} className="text-sm transition-colors"
        style={{ color: "var(--muted)" }}>
        &larr; Use a different email
      </button>
    </div>
  );
}

export default function LoginPage() {
  const [step, setStep] = useState<LoginStep>("enter_email");
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [devLink, setDevLink] = useState<string | undefined>();
  const [loginSessionId, setLoginSessionId] = useState<string | undefined>();
  const [handoffCode, setHandoffCode] = useState<string | undefined>();
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");
  const nextParam = searchParams.get("next");

  // Bring people back to the page that sent them here (a guestbook, a comment
  // box, a protected page) instead of always to Feed.
  useEffect(() => {
    rememberReturnTo(nextParam);
  }, [nextParam]);

  const urlErrorMessage = urlError
    ? OAUTH_ERROR_MESSAGES[urlError] || decodeURIComponent(urlError)
    : null;

  const handleEmailSubmit = (email: string, link?: string, sessionId?: string, code?: string) => {
    setSubmittedEmail(email);
    setDevLink(link);
    setLoginSessionId(sessionId);
    setHandoffCode(code);
    setStep("check_email");
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-16"
      style={{ background: "var(--background)", color: "var(--foreground)" }}>
      <div className="w-full max-w-sm rounded-2xl border shadow-sm p-8"
        style={{ borderColor: "var(--border)", background: "var(--surface)" }}>
        <div className="flex justify-center mb-8">
          <InkwellLogo />
        </div>

        {urlErrorMessage && step === "enter_email" && (
          <div className="mb-4 rounded-lg px-3 py-2 text-sm"
            style={{ background: "var(--danger-light, #fef2f2)", color: "var(--danger, #dc2626)" }}>
            {urlErrorMessage}
          </div>
        )}

        {step === "enter_email" && (
          <>
            <div className="mb-6 text-center">
              <h1 className="text-2xl font-semibold mb-1"
                style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}>
                Welcome back
              </h1>
              <p className="text-sm" style={{ color: "var(--muted)" }}>
                Sign in to your Inkwell account.
              </p>
            </div>
            <EnterEmailStep onSubmit={handleEmailSubmit} />

            {/* Divider */}
            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
              <span className="text-xs" style={{ color: "var(--muted)" }}>or</span>
              <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
            </div>

            <FediverseLogin />
            <BlueskyLogin next={nextParam} />
            <FediverseServersNote />
          </>
        )}

        {step === "check_email" && (
          <CheckEmailStep
            email={submittedEmail}
            devLink={devLink}
            loginSessionId={loginSessionId}
            handoffCode={handoffCode}
            onReset={() => setStep("enter_email")}
          />
        )}
      </div>

      <p className="mt-6 text-sm" style={{ color: "var(--muted)" }}>
        New to Inkwell?{" "}
        <Link href="/get-started" className="font-medium underline underline-offset-2" style={{ color: "var(--accent)" }}>
          Get started
        </Link>
      </p>
    </div>
  );
}
