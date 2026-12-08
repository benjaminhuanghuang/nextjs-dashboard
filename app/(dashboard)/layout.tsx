import { SidebarNav } from "@/components/dashboard/sidebar-nav";

export default function DashboardShellLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen w-full">
      <aside className="w-60 shrink-0 border-r bg-muted/20 p-4">
        <h2 className="mb-6 px-2 text-base font-semibold">Optimus Line Monitor</h2>
        <SidebarNav />
      </aside>
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
