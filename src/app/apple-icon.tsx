import { ImageResponse } from "next/og";

// Icon cho màn hình chính iPhone (apple-touch-icon) — nền full, bo góc do iOS tự thêm.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background:
            "linear-gradient(145deg, #4a5e3f 0%, #3a2f26 55%, #2e241d 100%)",
        }}
      >
        {/* Biểu tượng "chia hóa đơn": biểu đồ tròn donut 3 phần (kem · sage · vàng mù tạt) */}
        <svg width="112" height="112" viewBox="0 0 180 180">
          {/* phần kem */}
          <path
            d="M90 34 A56 56 0 0 1 138.497 118 L112.517 103 A26 26 0 0 0 90 64 Z"
            fill="#f3efe4"
            stroke="#2e241d"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* phần sage */}
          <path
            d="M138.497 118 A56 56 0 0 1 41.503 118 L67.483 103 A26 26 0 0 0 112.517 103 Z"
            fill="#8ba074"
            stroke="#2e241d"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* phần vàng mù tạt */}
          <path
            d="M41.503 118 A56 56 0 0 1 90 34 L90 64 A26 26 0 0 0 67.483 103 Z"
            fill="#d9b45a"
            stroke="#2e241d"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    ),
    { ...size }
  );
}
