"use client";
import { useState } from "react";
import {
  ArrowRight,
  Nfc,
  ShieldCheck,
  Smartphone,
  RefreshCw,
  Globe,
  KeyRound,
  UserRound,
} from "lucide-react";
import {
  Art,
  Brand,
  ModeSelect,
  PublicView,
  Theme,
} from "../components/shared";
import { blankConfig, modes, productTypes, type Mode } from "../lib/model";
export default function Home() {
  const [mode, setMode] = useState<Mode>("Recovery");
  const [tapped, setTapped] = useState(false);
  return (
    <>
      <header className="navtop">
        <Brand />
        <div className="row">
          <a className="secondary button" href="/activate">
            Activate LINK
          </a>
          <Theme />
          <a className="button primary" href="/sign-in">
            Sign in <ArrowRight size={16} />
          </a>
        </div>
      </header>
      <main className="site">
        <section className="hero">
          <div className="stack">
            <div className="eyebrow">PHYSICAL MEETS DIGITAL</div>
            <h1>
              One tap.
              <br />
              Endless ways
              <br />
              to connect.
            </h1>
            <p>
              LINK turns everyday objects into a gateway to the things you want
              to share. No app required. Just tap.
            </p>
            <div className="row">
              <a className="button primary" href="/activate">
                Activate your LINK <ArrowRight size={17} />
              </a>
              <a className="button secondary" href="#demo">
                Try a tap <Nfc size={17} />
              </a>
            </div>
          </div>
          <div className="hero-visual">
            {productTypes.map((p) => (
              <Art key={p} product={p} />
            ))}
          </div>
        </section>
        <section className="section">
          <h2>Designed for your everyday.</h2>
          <div className="grid">
            {productTypes.map((p, i) => (
              <article className="panel stack" key={p}>
                <div className="product-box">
                  <Art product={p} />
                </div>
                <h3>{p}</h3>
                <p>
                  {
                    [
                      "Your keys, connected.",
                      "Give your bag a way home.",
                      "Make introductions effortless.",
                      "One accessory, any purpose.",
                    ][i]
                  }
                </p>
                <span className="badge" style={{ justifySelf: "start" }}>
                  Purchasing coming soon
                </span>
              </article>
            ))}
          </div>
        </section>
        <section className="section">
          <h2>How LINK works</h2>
          <div className="grid">
            {[
              [
                KeyRound,
                "Activate",
                "Register your device with a private activation code.",
              ],
              [
                RefreshCw,
                "Customize",
                "Choose a mode and change your experience anytime.",
              ],
              [
                Smartphone,
                "Tap",
                "Anyone with a compatible phone can open your LINK.",
              ],
            ].map(([Icon, title, description]) => {
              const C = Icon as typeof KeyRound;
              return (
                <div className="panel stack" key={String(title)}>
                  <C size={28} />
                  <h3>{String(title)}</h3>
                  <p>{String(description)}</p>
                </div>
              );
            })}
          </div>
        </section>
        <section className="section two" id="demo">
          <div className="tap-demo">
            <div className="eyebrow">NFC simulator</div>
            <h2>Try a LINK tap.</h2>
            <p>
              No physical tag required. Choose a mode, then simulate a tap to
              preview the public experience.
            </p>
            <ModeSelect
              value={mode}
              onChange={(m) => {
                setMode(m);
                setTapped(false);
              }}
            />
            <button className="primary" onClick={() => setTapped(true)}>
              <Nfc size={18} />
              Simulate tap
            </button>
            <p>This demonstration does not record customer analytics.</p>
          </div>
          <div className="preview">
            {tapped ? (
              <PublicView
                mode={mode}
                preview
                config={{
                  ...blankConfig(
                    mode === "Recovery"
                      ? "Travel bag"
                      : mode === "Pet"
                        ? "Scout"
                        : "Otherkind demo",
                  ),
                  bio: "An example experience, created for LINK.",
                  instructions: "Send a message if you found this item.",
                  destination: "https://example.com",
                  ssid: "Otherkind Guest",
                  wifiPassword: "example-only",
                }}
              />
            ) : (
              <div className="public-card">
                <Nfc size={50} />
                <h2>Ready to tap</h2>
                <p>Your selected mode will appear here.</p>
              </div>
            )}
          </div>
        </section>
        <section className="section">
          <h2>One product. Ten modes.</h2>
          <div className="grid">
            {modes.map((m) => (
              <div className="panel row" key={m}>
                <Globe size={18} />
                {m}
              </div>
            ))}
          </div>
        </section>
        <section className="section two">
          <div className="stack">
            <ShieldCheck size={35} />
            <h2>Private by design.</h2>
            <p>
              Your NFC URL is public, not a password. Decide what to share.
              Recovery messages go to your inbox without exposing your private
              contact details. LINK does not contain GPS tracking hardware.
            </p>
          </div>
          <div className="stack">
            <h2>Questions?</h2>
            {[
              [
                "Do I need an app?",
                "No. Compatible NFC phones open a LINK web page.",
              ],
              [
                "Can I change modes?",
                "Yes, through LINK Connect, without reprogramming the tag.",
              ],
              [
                "Can LINK track my belongings?",
                "No. LINK can help a finder contact you; it does not independently locate items.",
              ],
              [
                "What if I lose my LINK?",
                "Enable lost mode to display recovery instructions and a private message form.",
              ],
            ].map(([q, a]) => (
              <details className="panel" key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
        <footer className="row between">
          <Brand />
          <a href="/sign-in" className="button secondary">
            <UserRound size={16} />
            Otherkind ID
          </a>
        </footer>
      </main>
    </>
  );
}
