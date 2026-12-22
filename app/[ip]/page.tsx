import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";

import HomePageContent from "@/components/HomePage";
import { isValidIpAddress } from "@/lib/ip";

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
  let decodedIp: string;

  try {
    decodedIp = decodeURIComponent(ip);
  } catch (error) {
    if (error instanceof URIError) {
      notFound();
    }
    throw error;
  }

  if (!isValidIpAddress(decodedIp)) {
    notFound();
  }

  return <HomePageContent queryIp={decodedIp} />;
}
