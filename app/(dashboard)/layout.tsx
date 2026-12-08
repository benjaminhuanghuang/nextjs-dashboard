import { SidebarNav } from "@/components/dashboard/sidebar-nav";
import { ThemeToggle } from "@/components/dashboard/theme-toggle";

export default function DashboardShellLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen w-full">
      <aside className="w-60 shrink-0 border-r bg-muted/20 p-4">
        <div className="mb-6 flex items-center justify-between px-2">
          <h2 className="text-base font-semibold">Line Monitor</h2>
          <ThemeToggle />
        </div>
        <SidebarNav />
      </aside>
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
