import { ImageResponse } from "next/og";

// Rendered at build time from the app's own palette. This replaces the static
// /orbitdesk-dashboard-8k.png that layout.tsx used to reference: that file was
// removed in 9b96672 ("public 91M -> 345KB lean") while the metadata entry
// stayed behind, so every shared link emitted an og:image that resolved to 404.
export const runtime = "edge";
export const alt = "OrbitDesk — Modern Workplace Operations Lab";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(180deg, #0a0a0a 0%, #131018 55%, #0a0a0a 100%)",
          padding: "72px",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -140,
            left: "30%",
            width: 660,
            height: 380,
            borderRadius: "9999px",
            background: "radial-gradient(closest-side, rgba(139,92,246,0.26), transparent)",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -160,
            right: "-40px",
            width: 560,
            height: 340,
            borderRadius: "9999px",
            background: "radial-gradient(closest-side, rgba(16,185,129,0.16), transparent)",
          }}
        />

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 18,
              height: 18,
              borderRadius: 9999,
              background: "#8B5CF6",
              boxShadow: "0 0 24px rgba(139,92,246,0.9)",
            }}
          />
          <div
            style={{
              color: "#A1A1AA",
              fontFamily: "monospace",
              fontSize: 26,
              letterSpacing: 6,
              textTransform: "uppercase",
            }}
          >
            IT support training lab
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ color: "#FAFAFA", fontSize: 96, fontWeight: 800, lineHeight: 1.0, letterSpacing: "-0.02em" }}>
            OrbitDesk
          </div>
          <div style={{ color: "#A78BFA", fontSize: 38, fontWeight: 600, lineHeight: 1.2 }}>
            Modern Workplace Operations Lab
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ color: "#A1A1AA", fontSize: 26, maxWidth: 720, lineHeight: 1.4 }}>
            Practise real Microsoft 365 support shifts — Entra ID conditional
            access, Intune compliance, Exchange mail flow and Teams escalation.
          </div>
          <div
            style={{
              color: "#0a0a0a",
              background: "#8B5CF6",
              borderRadius: 12,
              padding: "14px 26px",
              fontSize: 26,
              fontWeight: 700,
            }}
          >
            Open the lab
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
