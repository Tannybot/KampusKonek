import "@fontsource-variable/manrope/index.css";
import "./globals.css";
import "./explorer.css";
import "./panels.css";
import "./passport.css";
import "./character.css";

export const metadata = {
  title: "KampusKonek · SNSU Main Campus",
  description: "Explore. Discover. Connect. Belong. Your virtual gateway to SNSU.",
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f5f7f6",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
