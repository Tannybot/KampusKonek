import "@fontsource-variable/manrope/index.css";
import "./globals.css";

export const metadata = {
  title: "KampusKonek · SNSU Main Campus",
  description: "Explore. Discover. Connect. Belong. Your virtual gateway to SNSU.",
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#086b51",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
