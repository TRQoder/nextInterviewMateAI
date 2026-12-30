import { ImageResponse } from "next/og";
export const size = { width: 64, height: 64 };
export const contentType = "image/png";
export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        background: "#6144e8",
        borderRadius: 18,
        width: 64,
        height: 64,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {[22, 40, 29, 14].map((height) => (
        <div
          key={height}
          style={{
            background: "white",
            margin: 2,
            width: 6,
            borderRadius: 4,
            height,
          }}
        />
      ))}
    </div>,
    size,
  );
}
