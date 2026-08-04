import LiveChat from "../components/LiveChat";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

export default function DashboardLayout({
  children,
  activePage,
  onPageChange,
  user,
  onLogout,
}) {
  return (
    <div className="min-h-screen bg-[#050806]/55 text-white backdrop-blur-[1px]">
      <Topbar
        activePage={activePage}
        onPageChange={onPageChange}
        user={user}
        onLogout={onLogout}
      />

      <div className="flex min-h-[calc(100vh-4rem)]">
        <Sidebar
          activePage={activePage}
          onPageChange={onPageChange}
        />

        <main className="min-w-0 flex-1 overflow-x-hidden py-5 pl-[72px] pr-4 md:pl-20 md:pr-6 lg:pl-[84px] lg:pr-7">
          {children}
        </main>

        <LiveChat
          user={user}
        />
      </div>
    </div>
  );
}
