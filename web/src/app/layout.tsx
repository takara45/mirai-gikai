// フォントはサイト内のファイルを使う。next/font/google はビルド中に Google へ取りにいき、
// 返ってくるURLの形によってビルドが落ちるため使わない（フォント名の指定は globals.css の :root）
import "@fontsource-variable/lexend-giga/index.css";
import "@fontsource-variable/noto-sans-jp/index.css";
import "@fontsource-variable/noto-serif-jp/index.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import NextTopLoader from "nextjs-toploader";
import type { ReactNode } from "react";
import {
  BILLS_FEED_PATH,
  BILLS_FEED_TITLE,
} from "@/features/bills/shared/utils/bill-rss-feed";
import { env } from "@/lib/env";

const isDev = process.env.NODE_ENV === "development";
const isStaging = process.env.VERCEL_TARGET_ENV === "staging";
const siteTitle = "世田谷議会まるわかり";
const siteDescription =
  "世田谷区議会で何が決まり、自分の生活にどう関係するか。議案と質問を平易な言葉で伝えるプラットフォーム";
const siteName = "世田谷議会まるわかり";
const ogImage = {
  url: "/ogp.jpg",
  width: 1200,
  height: 630,
  alt: "世田谷議会まるわかりのOGPイメージ",
};

export const metadata: Metadata = {
  metadataBase: new URL(env.webUrl),
  title: siteTitle,
  description: siteDescription,
  keywords: [siteName, "議案", "政治", "日本", "政策", "解説", "世田谷区"],
  icons: {
    icon: isDev
      ? "/icons/pwa/icon_dev_192_v3.png"
      : isStaging
        ? "/icons/pwa/icon_staging_192.png"
        : "/icons/pwa/icon_android_192.png",
    apple: isStaging
      ? "/icons/pwa/icon_staging_ios.png"
      : "/icons/pwa/icon_ios.png",
  },
  manifest: "/manifest.json",
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    images: [ogImage],
    siteName,
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: [ogImage.url],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#ea580c",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="ja">
      <head>
        {/* RSSリーダーがサイトのURLからフィードを見つけられるようにする。
            metadata の alternates に置くと、alternates を返す子ページで丸ごと
            置き換わって消えるため、全ページ共通の head に直接置く */}
        <link
          rel="alternate"
          type="application/rss+xml"
          title={BILLS_FEED_TITLE}
          href={BILLS_FEED_PATH}
        />
      </head>
      <body className="font-sans antialiased bg-mirai-surface-light">
        <NextTopLoader showSpinner={false} color="#ea580c" />
        {children}
      </body>
    </html>
  );
}
