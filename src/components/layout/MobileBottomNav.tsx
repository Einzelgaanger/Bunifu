import { NavLink, useNavigate } from "react-router-dom";
import { Home, GraduationCap, MessageCircle, Mail, Menu } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { useNotifications } from "@/hooks/useNotifications";
import { NotificationBadge } from "@/components/ui/NotificationBadge";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/dashboard", label: "Home", icon: Home },
  { to: "/masomo", label: "Masomo", icon: GraduationCap, notificationKey: "masomo" as const },
  { to: "/ukumbi", label: "Ukumbi", icon: MessageCircle, notificationKey: "ukumbi" as const },
  { to: "/inbox", label: "Inbox", icon: Mail, notificationKey: "inbox" as const },
];

export function MobileBottomNav() {
  const isMobile = useIsMobile();
  const { setOpenMobile } = useSidebar();
  const { notifications } = useNotifications();
  const navigate = useNavigate();

  if (!isMobile) return null;

  return (
    <nav
      className="mobile-bottom-nav fixed bottom-0 left-0 right-0 z-50 border-t border-[#111827]/10 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90"
      aria-label="Main navigation"
    >
      <div className="flex items-stretch justify-around px-1 pt-1">
        {navItems.map(({ to, label, icon: Icon, notificationKey }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                "flex min-h-[52px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-2 text-[10px] font-medium transition-colors touch-manipulation",
                isActive ? "text-[#111827]" : "text-[#6B7280] hover:text-[#111827]"
              )
            }
          >
            {({ isActive }) => (
              <>
                <div className={cn("relative flex h-9 w-9 items-center justify-center rounded-md", isActive && "bg-[#2563EB]/15")}>
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                  {notificationKey && (
                    <NotificationBadge
                      count={notifications[notificationKey]}
                      onClick={() => navigate(to)}
                    />
                  )}
                </div>
                <span className="max-w-full truncate px-0.5">{label}</span>
              </>
            )}
          </NavLink>
        ))}

        <button
          type="button"
          onClick={() => setOpenMobile(true)}
          className="flex min-h-[52px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-2 text-[10px] font-medium text-[#6B7280] transition-colors hover:text-[#111827] touch-manipulation"
          aria-label="Open menu"
        >
          <span className="flex h-9 w-9 items-center justify-center">
            <Menu className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <span>More</span>
        </button>
      </div>
    </nav>
  );
}
