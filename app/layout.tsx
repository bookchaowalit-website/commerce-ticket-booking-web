import type { Metadata } from "next";
import { Anuphan, Kanit } from "next/font/google";
import { SITE_URL, SOCIAL_CARD } from "@/lib/site";
import "./globals.css";

const body = Anuphan({ variable: "--font-body", subsets: ["thai", "latin"], weight: ["400", "500", "600"] });
const title = Kanit({ variable: "--font-title", subsets: ["thai", "latin"], weight: "700" });

export const metadata: Metadata = {
  title: "หน้าเวที | จองบัตรคอนเสิร์ต (เว็บตัวอย่าง) | Bookchaowalit",
  description: "เว็บตัวอย่างจองบัตรคอนเสิร์ต: เลือกงาน รอบ โซน และที่นั่งจากผัง จำลองการจ่ายเงิน แล้วรับตั๋ว QR เก็บในเบราว์เซอร์นี้ ข้อมูลงานเป็นเรื่องสมมติ",
  authors: [{ name: "Bookchaowalit", url: "https://bookchaowalit.com" }],
  creator: "Bookchaowalit",
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", title: "หน้าเวที | จองบัตรคอนเสิร์ต (เว็บตัวอย่าง)", description: "เลือกงาน เลือกที่นั่งจากผัง แล้วรับตั๋วในเบราว์เซอร์", siteName: "Bookchaowalit", ...SOCIAL_CARD.openGraph },
  twitter: SOCIAL_CARD.twitter,
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="th" className={`${body.variable} ${title.variable}`}><body>{children}</body></html>;
}
