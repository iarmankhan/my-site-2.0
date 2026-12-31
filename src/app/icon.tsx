import { ImageResponse } from "next/og";

// Favicon: scarlet tile (his cap) with a bold lowercase "a" wordmark.
export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#ed5b39",
        borderRadius: 14,
      }}
    >
      <div
        style={{
          display: "flex",
          color: "#fff9ed",
          fontSize: 46,
          fontWeight: 800,
          lineHeight: 1,
          marginTop: -2,
        }}
      >
        a
      </div>
    </div>,
    { ...size },
  );
}
