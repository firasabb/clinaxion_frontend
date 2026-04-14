import { useNavigate, useLocation } from "react-router-dom";
import { HeartPulse, FolderKanban, Users, ClipboardList, LogOut, ChevronRight, ShieldCheck, ImageIcon, MessageSquare } from "lucide-react";

const NAV = [
  { label: "Projects",      path: "/admin/projects",      icon: FolderKanban },
  { label: "Users",         path: "/admin/users",         icon: Users },
  { label: "Submissions",   path: "/admin/submissions",   icon: ClipboardList },
  { label: "Prerequisites", path: "/admin/prerequisites", icon: ShieldCheck },
  { label: "Asset Queue",   path: "/admin/assets",        icon: ImageIcon },
  { label: "Messages",      path: "/admin/messages",      icon: MessageSquare },
];

/** @param {{ children: React.ReactNode, onLogout: () => void }} props */
export function AdminLayout({ children, onLogout }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen bg-background text-foreground lg:flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex w-60 shrink-0 flex-col border-r border-white/10 bg-card/40 backdrop-blur-xl">
        <div className="sticky top-0 h-screen flex flex-col p-4">
          {/* Logo */}
          <div className="flex items-center gap-2.5 px-2 mb-8">
            <div className="size-8 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20">
              <HeartPulse className="size-4 text-white" />
            </div>
            <div>
              <span className="text-sm font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                ClinAxion
              </span>
              <p className="text-[10px] text-muted-foreground leading-none mt-0.5">Admin Panel</p>
            </div>
          </div>

          {/* Nav */}
          <nav className="space-y-1 flex-1">
            {NAV.map(({ label, path, icon: Icon }) => {
              const active = pathname === path || pathname.startsWith(path + "/");
              return (
                <button
                  key={path}
                  type="button"
                  onClick={() => navigate(path)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                    active
                      ? "border border-primary/20 bg-primary/10 font-medium text-primary"
                      : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                  }`}
                >
                  <Icon className="size-4 shrink-0" />
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Logout */}
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <LogOut className="size-4 shrink-0" />
            Log out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile top bar */}
        <header className="lg:hidden sticky top-0 z-30 border-b border-white/10 bg-background/80 backdrop-blur-xl">
          <div className="flex items-center gap-3 px-4 h-14">
            <div className="size-7 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <HeartPulse className="size-4 text-white" />
            </div>
            <span className="text-sm font-bold text-foreground">Admin Panel</span>
            <div className="flex-1" />
            {NAV.map(({ label, path, icon: Icon }) => (
              <button
                key={path}
                type="button"
                onClick={() => navigate(path)}
                className={`p-2 rounded-lg text-xs transition-colors ${
                  pathname.startsWith(path)
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                title={label}
              >
                <Icon className="size-4" />
              </button>
            ))}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

/** Reusable page header with optional action button */
export function PageHeader({ title, description, action }) {
  return (
    <div className="flex items-start justify-between gap-4 mb-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** Breadcrumb trail */
export function Breadcrumb({ items }) {
  return (
    <nav className="flex items-center gap-1.5 text-xs text-muted-foreground mb-6">
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && <ChevronRight className="size-3" />}
          <span className={i === items.length - 1 ? "text-foreground font-medium" : ""}>{item}</span>
        </span>
      ))}
    </nav>
  );
}
