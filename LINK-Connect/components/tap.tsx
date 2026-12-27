"use client";
import { useEffect, useRef, useState } from "react";
import { api, PublicView, Brand, Theme } from "./shared";
import { type Config, type Mode } from "../lib/model";
export function Tap({ publicId }: { publicId: string }) {
  const [data, setData] = useState<{
    status: string;
    mode?: Mode;
    config?: Config;
    lost?: boolean;
  }>({ status: "loading" });
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    api("tap", { publicId })
      .then(setData)
      .catch(() => setData({ status: "error" }));
  }, [publicId]);
  return (
    <>
      <header className="navtop">
        <Brand />
        <Theme />
      </header>
      {data.status === "active" && data.mode && data.config ? (
        <PublicView
          mode={data.mode}
          config={data.config}
          lost={data.lost}
          publicId={publicId}
        />
      ) : (
        <main className="public-card">
          <h1>
            {(
              {
                loading: "Connecting…",
                unknown: "LINK not found",
                unactivated: "This LINK is not activated",
                disabled: "This LINK is disabled",
                invalid: "This LINK needs setup",
                error: "LINK is temporarily unavailable",
              } as Record<string, string>
            )[data.status] || "LINK unavailable"}
          </h1>
          <p>
            {data.status === "unactivated"
              ? "If you own this product, use the private activation code included in its packaging."
              : "LINK requires an internet connection."}
          </p>
          {data.status === "unactivated" && (
            <a className="button primary" href="/activate">
              Activate LINK
            </a>
          )}
          <a href="/" className="button secondary">
            Learn about LINK
          </a>
        </main>
      )}
    </>
  );
}
