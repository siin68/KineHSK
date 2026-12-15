import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource-variable/noto-sans-sc";
import "./globals.css";
import "./welcome.css";
export const metadata: Metadata = {
  title: {
    default: "KineHSK · Tiếng Trung cho người Việt",
    template: "%s · KineHSK",
  },
  description:
    "Học tiếng Trung từ phát âm đến giao tiếp hằng ngày, ôn HSK và luyện nói trong công việc.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
