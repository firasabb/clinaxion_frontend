import { useState } from "react";
import { LogOut, Menu, MoreVertical, Settings, Share2 } from "lucide-react";
import { toast } from "sonner";
import { DashboardSidebarContent, type DashboardPage } from "./DashboardSidebar";
import { SharePopup } from "./SharePopup";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Sheet, SheetContent } from "./ui/sheet";

interface DashboardHeaderProps {
  onLogout: () => void;
  activePage?: DashboardPage;
  onNavigate?: (page: DashboardPage) => void;
}

export function DashboardHeader({ onLogout, activePage = "home", onNavigate }: DashboardHeaderProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sharePopupOpen, setSharePopupOpen] = useState(false);

  return (
    <header className="bg-card/50 backdrop-blur-xl border-b border-white/10 sticky top-0 z-40">
      <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setMobileSidebarOpen(true)}
            className="lg:hidden hover:bg-white/10"
            aria-label="Open navigation menu"
          >
            <Menu className="size-5" />
          </Button>
          <h1 className="text-xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
            Clinaxion
          </h1>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="hover:bg-white/10">
              <MoreVertical className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuPortal>
              <DropdownMenuContent className="w-40">
              <DropdownMenuItem onClick={() => setSharePopupOpen(true)}>
                <Share2 className="size-4" />
                Share
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => toast.success("Settings coming soon")}>
                <Settings className="size-4" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={onLogout}>
                <LogOut className="size-4" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenuPortal>
        </DropdownMenu>
      </div>

      <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
        <SheetContent side="left" className="w-[85%] border-r border-white/10 bg-card/90 p-4 sm:max-w-xs">
          <DashboardSidebarContent
            activePage={activePage}
            onNavigate={(page) => {
              onNavigate?.(page);
              setMobileSidebarOpen(false);
            }}
          />
        </SheetContent>
      </Sheet>

      <SharePopup open={sharePopupOpen} onOpenChange={setSharePopupOpen} />
    </header>
  );
}
