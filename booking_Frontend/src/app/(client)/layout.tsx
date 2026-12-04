import { Metadata } from "next";
import Footer from "./components/footer/Footer";
import Header from "./components/header/Header";
import HeaderTop from "./components/header/HeaderTop";
import VoiceAssistant from "./components/main/Voiceassistant";
import dynamic from "next/dynamic";

const ChatBoxAL = dynamic(() => import("./components/main/ChatBoxAl"));
const ChatBox = dynamic(() => import("./components/main/ChatBox"));

export const metadata: Metadata = {
  title: "XTRAVEL - Travel Agency",
  description: "Trang chủ của XTRAVEL",
  icons: {
    icon: "/logotittle.svg",
  },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header>
        <HeaderTop />
        <Header />
      </header>
      <main className="flex-1">{children}</main>
      <ChatBoxAL />
      <ChatBox />
      <VoiceAssistant />
      <footer>
        <Footer />
      </footer>
    </div>
  );
}
