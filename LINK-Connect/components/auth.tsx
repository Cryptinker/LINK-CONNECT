"use client";
import { useEffect, useState } from "react";
import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
} from "firebase/auth";
import { Brand, Theme, api } from "./shared";
export function Auth({ activate = false }: { activate?: boolean }) {
  const [signup, setSignup] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [demo, setDemo] = useState<boolean|null>(null),
    [message, setMessage] = useState("");
  useEffect(() => {
    api()
      .then((x) => {
        setDemo(x.demo);
        if (x.user) location.href = activate ? "/app/activate" : "/app";
      })
      .catch((e) => setError(e.message));
  }, [activate]);
  function firebaseAuth() {
    const options = {
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    };
    if (!options.apiKey || !options.projectId || !options.authDomain)
      throw new Error("Firebase browser configuration missing.");
    return getAuth(getApps()[0] ?? initializeApp(options));
  }
  return (
    <main className="login">
      <div className="panel stack">
        <div className="row between">
          <Brand />
          <Theme />
        </div>
        <div>
          <div className="eyebrow">OTHERKIND ID</div>
          <h1>{signup ? "Create account" : "Welcome back."}</h1>
          <p>
            {activate
              ? "Sign in to activate your LINK."
              : "Manage your LINK collection."}
          </p>
        </div>
        {demo && (
          <div className="callout">
            <strong>Local demo</strong>
            <p>Demo data and authentication. No real customer information.</p>
          </div>
        )}
        {error && (
          <div role="alert" className="alert">
            {error}
          </div>
        )}
        {message && <div className="alert success">{message}</div>}
        <form
          className="form"
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            setBusy(true);
            const f = new FormData(e.currentTarget);
            try {
              if (demo) {
                await api(signup ? "signup" : "login", Object.fromEntries(f));
              } else {
                const auth = firebaseAuth();
                const credentials = signup
                  ? await createUserWithEmailAndPassword(
                      auth,
                      String(f.get("email")),
                      String(f.get("password")),
                    )
                  : await signInWithEmailAndPassword(
                      auth,
                      String(f.get("email")),
                      String(f.get("password")),
                    );
                if (signup) {
                  await updateProfile(credentials.user, {
                    displayName: String(f.get("name")),
                  });
                  await sendEmailVerification(credentials.user);
                  await signOut(auth);
                  setMessage(
                    "Check your inbox, verify your email, then sign in.",
                  );
                  setSignup(false);
                  return;
                }
                await api("firebaseSession", {
                  token: await credentials.user.getIdToken(),
                });
                await signOut(auth);
              }
              location.href = activate ? "/app/activate" : "/app";
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {signup && (
            <label>
              Name
              <input name="name" required autoComplete="name" />
            </label>
          )}
          <label>
            Email
            <input
              id="login-email"
              name="email"
              type="email"
              required
              autoComplete="email"
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              minLength={10}
              required
              autoComplete={signup ? "new-password" : "current-password"}
            />
          </label>
          <button className="primary" disabled={busy||demo===null}>
            {busy ? "Please wait…" : signup ? "Create Otherkind ID" : "Sign in"}
          </button>
        </form>
        <button className="ghost" onClick={() => setSignup(!signup)}>
          {signup
            ? "Already have an account? Sign in"
            : "New to Otherkind? Create an account"}
        </button>
        <button
          className="ghost"
          onClick={async () => {
            const email = (
              document.getElementById("login-email") as HTMLInputElement
            ).value;
            if (!email) {
              setError("Enter your email address first.");
              return;
            }
            try {
              if (demo) {
                const r = await api("resetPassword", { email });
                setMessage(r.message);
              } else {
                await sendPasswordResetEmail(firebaseAuth(), email);
                setMessage(
                  "If the account exists, a reset email has been sent.",
                );
              }
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        >
          Forgot password?
        </button>
        {demo && (
          <>
            <hr className="divider" />
            <button
              className="secondary"
              onClick={async () => {
                try {
                  await api("login", {
                    email: "jordan@demo.otherkind.local",
                    password: "LinkDemo2026!",
                  });
                  location.href = activate ? "/app/activate" : "/app";
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              Try demo customer
            </button>
            <button
              className="secondary"
              onClick={async () => {
                try {
                  await api("login", {
                    email: "admin@demo.otherkind.local",
                    password: "LinkDemo2026!",
                  });
                  location.href = "/admin";
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              Try demo manufacturing admin
            </button>
          </>
        )}
      </div>
    </main>
  );
}
