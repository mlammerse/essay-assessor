import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import GlyphBackground from "./components/GlyphBackground";
import "./globals.css";

export const metadata: Metadata = {
  title: "Thinkpiece — Critical-Thinking Essay Check",
  description:
    "Paste an essay and get Bloom's-Taxonomy critical-thinking questions, then AI feedback on the student's understanding.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body>
          {/* Animated glyph background sits behind every page. */}
          <GlyphBackground />
          <div className="app-root">{children}</div>
        </body>
      </html>
    </ClerkProvider>
  );
}
