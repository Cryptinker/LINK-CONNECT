"use client";
import React, { useEffect, useState, useId } from "react";
import {
  Moon,
  Sun,
  Copy,
  Download,
  ExternalLink,
  Link2,
  ShieldCheck,
  Wifi,
  MessageCircle,
  ArrowUpRight,
  Nfc,
} from "lucide-react";
import QRCode from "qrcode";
import {
  type Config,
  type Mode,
  type Product,
  blankConfig,
  modes,
} from "../lib/model";
export async function api(action?: string, data: Record<string, unknown> = {}) {
  const r = await fetch(
    "/api/link",
    action
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, ...data }),
        }
      : { cache: "no-store" },
  );
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || "Request failed");
  return j;
}
export function Brand() {
  return (
    <a href="/" className="brand" aria-label="Otherkind home">
      <img src="/icon.svg" alt="" />
      OTHERKIND
      <span
        style={{ fontWeight: 400, letterSpacing: 0, color: "var(--muted)" }}
      >
        {" "}
        / LINK
      </span>
    </a>
  );
}
export function Theme() {
  const [light, setLight] = useState(false);
  useEffect(() => {
    const x = localStorage.getItem("theme") === "light";
    setLight(x);
    document.documentElement.dataset.theme = x ? "light" : "dark";
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return (
    <button
      className="theme secondary"
      aria-label="Toggle color theme"
      onClick={() => {
        const x = !light;
        setLight(x);
        localStorage.setItem("theme", x ? "light" : "dark");
        document.documentElement.dataset.theme = x ? "light" : "dark";
      }}
    >
      {light ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  );
}
export function Art({ product }: { product: Product }) {
  const gradient = useId().replace(/:/g, "");
  const k = product === "LINK Key",
    t = product === "LINK Tag",
    c = product === "LINK Card";
  return (
    <svg
      className="product-art"
      viewBox="0 0 240 160"
      role="img"
      aria-label={product + " illustration"}
    >
      <defs>
        <linearGradient id={gradient} x1="0" x2="1" y1="0" y2="1">
          <stop stopColor="#54595b" />
          <stop offset=".5" stopColor="#292c2e" />
          <stop offset="1" stopColor="#141618" />
        </linearGradient>
      </defs>
      {k ? (
        <>
          <circle
            cx="72"
            cy="48"
            r="27"
            stroke="#9c9f9d"
            strokeWidth="7"
            fill="none"
          />
          <rect
            x="69"
            y="40"
            width="101"
            height="93"
            rx="26"
            transform="rotate(-12 120 80)"
            fill={"url(#" + gradient + ")"}
            stroke="#666c6c"
            strokeWidth="1.6"
          />
          <rect
            x="77"
            y="50"
            width="84"
            height="74"
            rx="20"
            transform="rotate(-12 120 80)"
            fill="none"
            stroke="#151618"
          />
        </>
      ) : t ? (
        <>
          <path
            d="M106 39V21q0-14 14-14t14 14v20"
            fill="none"
            stroke="#878a88"
            strokeWidth="6"
          />
          <rect
            x="76"
            y="30"
            width="88"
            height="117"
            rx="15"
            fill={"url(#" + gradient + ")"}
            stroke="#707576"
          />
          <rect x="106" y="42" width="28" height="9" rx="4" fill="#151618" />
        </>
      ) : c ? (
        <>
          <rect
            x="30"
            y="32"
            width="180"
            height="101"
            rx="12"
            transform="rotate(-8 120 80)"
            fill={"url(#" + gradient + ")"}
            stroke="#888d8b"
          />
          <path d="M44 113l153-22" stroke="#606662" />
        </>
      ) : (
        <>
          <rect
            x="76"
            y="36"
            width="88"
            height="88"
            rx="27"
            fill={"url(#" + gradient + ")"}
            stroke="#777d7b"
          />
          <rect
            x="85"
            y="45"
            width="70"
            height="70"
            rx="21"
            fill="none"
            stroke="#555b59"
          />
        </>
      )}
      <g
        transform="translate(108 72)"
        fill="none"
        stroke="#d9ded9"
        strokeWidth="3"
        strokeLinecap="round"
      >
        <path d="M15 0H7a8 8 0 0 0 0 16h6M9 4h8a8 8 0 0 1 0 16h-6" />
      </g>
      <text
        x="120"
        y="108"
        textAnchor="middle"
        fill="#bfc5c0"
        fontSize="6"
        letterSpacing="2"
      >
        LINK
      </text>
    </svg>
  );
}
export function QR({
  url,
  download = true,
}: {
  url: string;
  download?: boolean;
}) {
  const [data, setData] = useState("");
  useEffect(() => {
    QRCode.toDataURL(url, { margin: 2, width: 360, errorCorrectionLevel: "M" })
      .then(setData)
      .catch(() => setData(""));
  }, [url]);
  return data ? (
    <div className="stack" style={{ justifyItems: "start" }}>
      <img className="qr" src={data} alt="QR code for permanent LINK URL" />
      {download && (
        <a className="button secondary" download="LINK-QR.png" href={data}>
          <Download size={16} />
          Download QR
        </a>
      )}
    </div>
  ) : (
    <p>Generating QR…</p>
  );
}
export function CopyButton({
  value,
  label = "Copy URL",
}: {
  value: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="secondary"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          window.prompt("Copy the value:", value);
        }
      }}
    >
      <Copy size={16} />
      {copied ? "Copied" : label}
    </button>
  );
}
export function ModeSelect({
  value,
  onChange,
}: {
  value: Mode;
  onChange: (mode: Mode) => void;
}) {
  return (
    <label>
      Mode
      <select value={value} onChange={(e) => onChange(e.target.value as Mode)}>
        {modes.map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
    </label>
  );
}
export function ConfigEditor({
  config,
  onChange,
  mode,
}: {
  config: Config;
  onChange: (c: Config) => void;
  mode: Mode;
}) {
  const field = (key: keyof Config, label: string, textarea = false) => (
    <label key={key}>
      {label}
      {textarea ? (
        <textarea
          aria-label={label}
          value={String(config[key])}
          onChange={(e) => onChange({ ...config, [key]: e.target.value })}
        />
      ) : (
        <input
          aria-label={label}
          value={String(config[key])}
          onChange={(e) => onChange({ ...config, [key]: e.target.value })}
        />
      )}
    </label>
  );
  const check = (
    key: "showEmail" | "showPhone" | "showMedical",
    label: string,
  ) => (
    <label>
      <input
        type="checkbox"
        checked={config[key]}
        onChange={(e) => onChange({ ...config, [key]: e.target.checked })}
      />
      {label}
    </label>
  );
  return (
    <div className="form">
      {mode === "Custom URL" ? (
        <>
          {field("destination", "HTTPS destination")}
          <p>
            Visitors will be redirected to this address. Use only trusted
            websites.
          </p>
        </>
      ) : mode === "Wi-Fi" ? (
        <>
          {field("name", "Title")}
          {field("ssid", "Guest network name")}
          {field("wifiPassword", "Guest network password")}
          <p className="callout">
            This information is public. Never use LINK for private network
            credentials.
          </p>
        </>
      ) : (
        <>
          {field(
            "name",
            mode === "Pet"
              ? "Pet name"
              : mode === "Recovery"
                ? "Item name"
                : "Display name",
          )}
          {["Identity", "Business", "Portfolio", "Social"].includes(mode) &&
            field(
              "subtitle",
              mode === "Business" ? "Company / job title" : "Subtitle",
            )}
          {field("image", "Image URL (HTTPS, optional)")}
          {[
            "Identity",
            "Business",
            "Portfolio",
            "Social",
            "Message",
            "Information",
          ].includes(mode) &&
            field("bio", mode === "Message" ? "Message" : "Description", true)}
          {["Pet", "Recovery", "Information"].includes(mode) &&
            field("instructions", "Instructions", true)}
          {mode === "Pet" && (
            <>
              {check("showMedical", "Publish medical information")}
              {field("medical", "Medical information", true)}
            </>
          )}
          {["Identity", "Business"].includes(mode) && (
            <>
              {field("email", "Contact email")}
              {check("showEmail", "Publish email")}
              {field("phone", "Contact phone")}
              {check("showPhone", "Publish phone")}
            </>
          )}
          {!["Recovery", "Pet"].includes(mode) && (
            <>
              {field("website", "Website (HTTPS)")}
              <div className="stack">
                <div className="row between">
                  <label>Links / projects</label>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() =>
                      onChange({
                        ...config,
                        links: [...config.links, { label: "", url: "" }],
                      })
                    }
                  >
                    Add link
                  </button>
                </div>
                {config.links.map((l, i) => (
                  <div className="panel form" key={i}>
                    <label>
                      Label
                      <input
                        value={l.label}
                        onChange={(e) =>
                          onChange({
                            ...config,
                            links: config.links.map((x, j) =>
                              j === i ? { ...x, label: e.target.value } : x,
                            ),
                          })
                        }
                      />
                    </label>
                    <label>
                      HTTPS URL
                      <input
                        value={l.url}
                        onChange={(e) =>
                          onChange({
                            ...config,
                            links: config.links.map((x, j) =>
                              j === i ? { ...x, url: e.target.value } : x,
                            ),
                          })
                        }
                      />
                    </label>
                    <button
                      type="button"
                      className="secondary"
                      onClick={() =>
                        onChange({
                          ...config,
                          links: config.links.filter((_, j) => i !== j),
                        })
                      }
                    >
                      Remove link
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
const safeLink = (url: string) => {
  try {
    return (
      new URL(url).protocol === "https:" &&
      !new URL(url).username &&
      !new URL(url).password
    );
  } catch {
    return false;
  }
};
const vfield = (x: string) =>
  x
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
export function PublicView({
  mode,
  config,
  lost = false,
  publicId,
  preview = false,
}: {
  mode: Mode;
  config: Config;
  lost?: boolean;
  publicId?: string;
  preview?: boolean;
}) {
  const [sent, setSent] = useState(false),
    [error, setError] = useState("");
  const c = config || blankConfig();
  function vcard() {
    const text = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      "FN:" + vfield(c.name),
      "TITLE:" + vfield(c.subtitle),
      c.email && "EMAIL:" + vfield(c.email),
      c.phone && "TEL:" + vfield(c.phone),
      "URL:" + vfield(c.website),
      "END:VCARD",
    ]
      .filter(Boolean)
      .join("\r\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/vcard" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "LINK-contact.vcf";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <div className="public-card">
      <div className="row between">
        <div className="eyebrow">OTHERKIND / LINK</div>
        <Nfc size={20} />
      </div>
      {lost && <div className="callout">This item has been marked lost.</div>}
      {c.image && safeLink(c.image) ? (
        <img src={c.image} alt="" className="avatar" />
      ) : (
        <div className="avatar">
          {(c.name || mode).slice(0, 2).toUpperCase()}
        </div>
      )}
      {preview ? <h2>{c.name || mode}</h2> : <h1>{c.name || mode}</h1>}
      {c.subtitle && <p>{c.subtitle}</p>}
      {c.bio && <p style={{ whiteSpace: "pre-wrap" }}>{c.bio}</p>}
      {c.instructions && (
        <p style={{ whiteSpace: "pre-wrap" }}>{c.instructions}</p>
      )}
      {c.medical && <div className="callout">{c.medical}</div>}
      {mode === "Custom URL" && (
        <>
          <p>You’re leaving Otherkind LINK for:</p>
          <p className="copy">{c.destination || "No destination configured"}</p>
          {safeLink(c.destination) && (
            <a
              className="button primary"
              href={preview ? "#" : c.destination}
              onClick={(e) => {
                if (preview) e.preventDefault();
              }}
            >
              Continue <ExternalLink size={16} />
            </a>
          )}
        </>
      )}
      {mode === "Wi-Fi" && (
        <div className="panel stack">
          <Wifi />
          <label>Network: {c.ssid}</label>
          <label>Password: {c.wifiPassword}</label>
          <CopyButton value={c.wifiPassword} label="Copy guest password" />
        </div>
      )}
      {["Business", "Identity"].includes(mode) && (
        <>
          <button className="primary" onClick={vcard}>
            <Download size={16} />
            Save contact
          </button>
          {c.email && <p>{c.email}</p>}
          {c.phone && <p>{c.phone}</p>}
        </>
      )}
      {safeLink(c.website) && (
        <a className="button secondary" href={c.website} rel="noreferrer">
          <Link2 size={16} />
          Website
          <ArrowUpRight size={14} />
        </a>
      )}
      {c.links
        .filter((l) => safeLink(l.url))
        .map((l, i) => (
          <a className="button secondary" key={i} href={l.url} rel="noreferrer">
            {l.label}
            <ArrowUpRight size={14} />
          </a>
        ))}
      {["Recovery", "Pet"].includes(mode) && (
        <>
          <hr className="divider" />
          <h2>Contact owner</h2>
          {sent ? (
            <div className="alert success">Your message was sent.</div>
          ) : (
            <form
              className="form"
              onSubmit={async (e) => {
                e.preventDefault();
                if (preview) return;
                const form = new FormData(e.currentTarget);
                try {
                  await api("recovery", {
                    publicId,
                    message: form.get("message"),
                    contact: form.get("contact"),
                    location: form.get("location"),
                    website: form.get("website"),
                  });
                  setSent(true);
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              {error && <p className="alert">{error}</p>}
              <label>
                Message
                <textarea name="message" required maxLength={2000} />
              </label>
              <label>
                Your contact (optional)
                <input name="contact" maxLength={300} />
              </label>
              <label>
                Where you found it (optional)
                <input name="location" maxLength={300} />
              </label>
              <label className="sr-only" aria-hidden="true">
                Website
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
              <button disabled={preview} className="primary">
                <MessageCircle size={16} />
                Send message
              </button>
            </form>
          )}
          <p style={{ fontSize: 12 }}>
            Your exact location is not collected. LINK is not a GPS tracker.
          </p>
        </>
      )}
      <div className="row muted" style={{ fontSize: 12 }}>
        <ShieldCheck size={16} /> Powered by Otherkind LINK
      </div>
      {publicId && !preview && (
        <button
          className="ghost"
          onClick={async () => {
            const reason = window.prompt("Reason for reporting this LINK:");
            if (reason)
              try {
                await api("report", { publicId, reason });
                window.alert("Report submitted.");
              } catch (e) {
                window.alert((e as Error).message);
              }
          }}
        >
          Report abuse
        </button>
      )}
    </div>
  );
}
