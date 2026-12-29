import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_ORIGIN ?? "http://127.0.0.1:3000"),
  title: { default: "PulseDesk", template: "%s · PulseDesk" },
  description: "Original short explainers on consumer technology and home life.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body>{children}</body>
    </html>
  );
}
