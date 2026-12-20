import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site/site";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px",
          background: "linear-gradient(135deg, #082f49 0%, #0f172a 55%, #3f1d0b 100%)",
          color: "#f8fafc",
        }}
      >
        <div style={{ fontSize: 34, color: "#fbbf24", letterSpacing: 2 }}>
          MULTIPLAYER PARTY GAMES
        </div>
        <div style={{ fontSize: 92, fontWeight: 700, marginTop: 18 }}>{SITE_NAME}</div>
        <div style={{ fontSize: 36, marginTop: 24, color: "#cbd5e1" }}>
          Classic trivia, geography maps, and Undercover rooms
        </div>
      </div>
    ),
    size
  );
}
