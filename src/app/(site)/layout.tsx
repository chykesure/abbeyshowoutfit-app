import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ChatWidget from "@/components/ChatWidget";
import { SiteTabs } from "@/components/SiteTabs";
import { TabBarSpacer } from "@/components/MobileTabBar";
import { getSessionUser } from "@/lib/auth";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  return (
    <div className="flex min-h-screen flex-col bg-ink-900">
      <Navbar userName={user?.name ?? null} />
      <main className="flex-1">{children}</main>
      <Footer />
      <TabBarSpacer />
      <ChatWidget />
      <SiteTabs loggedIn={!!user} />
    </div>
  );
}
