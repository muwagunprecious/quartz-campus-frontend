import type { Metadata } from "next";
import "./globals.css";
import TopBar from "@/components/layout/TopBar";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { DeliveryProvider } from "@/context/DeliveryContext";
import { AuthProvider } from "@/context/AuthContext";
import DeliveryStatusWidget from "@/components/delivery/DeliveryStatusWidget";
import NegotiationApprovalModal from "@/components/delivery/NegotiationApprovalModal";
import GlobalNotificationPopup from "@/components/common/GlobalNotificationPopup";
import AdminMessagePopup from "@/components/common/AdminMessagePopup";
import AiAssistant from "@/components/ai/AiAssistant";

export const metadata: Metadata = {
  title: "CampusMart - Student Marketplace",
  description: "Buy and sell safely on your campus.",
};

import { Toaster } from 'react-hot-toast';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-poppins antialiased bg-bgmain flex flex-col min-h-screen text-textprimary">
        <AuthProvider>
          <DeliveryProvider>
            <Toaster position="top-center" />
            <TopBar />
            <Header />
            <div className="flex-grow">
              {children}
            </div>
            <DeliveryStatusWidget />
            <NegotiationApprovalModal />
            <GlobalNotificationPopup />
            <AdminMessagePopup />
            <AiAssistant />
            <Footer />
          </DeliveryProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
