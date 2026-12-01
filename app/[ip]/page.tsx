import type { Metadata, Viewport } from "next";

import HomePageContent from "@/components/HomePage";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f7f9fc",
};

export const metadata: Metadata = {
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
  },
  other: { "apple-mobile-web-app-capable": "yes" },
};

export default async function Page({
  params,
}: {
  params: Promise<{ ip: string }>;
}) {
  const { ip } = await params;
  return <HomePageContent queryIp={decodeURIComponent(ip)} />;
}
