import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Navbar from "../components/Navbar";
import Sidebar from "../components/sidebar";
import StartupLoader from "../components/StartupLoader";
import Footer from "../components/Footer";
import PortfolioChatbot from "../components/PortfolioChatbot";
import "./globals.css";
import "ldrs/react/Pulsar.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Vitalis Tembo | Portfolio",
  description: "Explore the work and experience of Vitalis Tembo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full bg-white antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Navbar />
        <Sidebar />
        <div>{children}</div>
        <Footer />
        <PortfolioChatbot />
        <StartupLoader />
      </body>
    </html>
  );
}
