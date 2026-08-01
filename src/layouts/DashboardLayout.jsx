import Sidebar from "../components/Sidebar";

export default function DashboardLayout({
  children,
  activePage,
  onPageChange,
}) {
  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <div className="grid min-h-screen lg:grid-cols-[260px_1fr]">
        <Sidebar
          activePage={activePage}
          onPageChange={onPageChange}
        />

        <main className="min-w-0 p-6 md:p-10">
          {children}
        </main>
      </div>
    </div>
  );
}