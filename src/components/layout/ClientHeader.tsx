import { useState } from "react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { ProfilePictureModal } from "@/components/ui/ProfilePictureModal";
import { useProfile } from "./AppLayout";
import BackButton from "@/components/ui/BackButton";
import { useLocation } from "react-router-dom";
import { Award, Users, Calendar, Briefcase, MessageSquare, BookOpen, GraduationCap, User, Wallet } from "lucide-react";
import { WalletBadge, WalletTopUpDialog } from "@/components/wallet/WalletTopUpDialog";

export function ClientHeader() {
  const profile = useProfile();
  const location = useLocation();
  const [walletOpen, setWalletOpen] = useState(false);

  const getTabInfo = (pathname: string) => {
    const pathMap: Record<string, { name: string; icon: React.ReactNode }> = {
      "/dashboard": { name: "Dashboard", icon: <BookOpen className="h-4 w-4" /> },
      "/ukumbi": { name: "Ukumbi", icon: <Users className="h-4 w-4" /> },
      "/events": { name: "Tukio", icon: <Calendar className="h-4 w-4" /> },
      "/ajira": { name: "Ajira", icon: <Briefcase className="h-4 w-4" /> },
      "/inbox": { name: "Inbox", icon: <MessageSquare className="h-4 w-4" /> },
      "/units": { name: "Units", icon: <BookOpen className="h-4 w-4" /> },
      "/alumni": { name: "Alumni", icon: <GraduationCap className="h-4 w-4" /> },
      "/sifa": { name: "Sifa", icon: <Award className="h-4 w-4" /> },
      "/wallet": { name: "Credits", icon: <Wallet className="h-4 w-4" /> },
      "/masomo": { name: "Masomo", icon: <GraduationCap className="h-4 w-4" /> },
    };

    if (pathname.startsWith("/profile/")) {
      return { name: "Profile", icon: <User className="h-4 w-4" /> };
    }

    return pathMap[pathname] || { name: "Bunifu", icon: <BookOpen className="h-4 w-4" /> };
  };

  const currentTab = getTabInfo(location.pathname);

  return (
    <header className="sticky top-0 z-40 flex h-14 min-h-[44px] shrink-0 items-center gap-1.5 border-b border-[#111827]/10 bg-white px-2 sm:gap-2 sm:px-4 safe-area-padding">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span className="page-hero__tick hidden sm:inline-block shrink-0" aria-hidden />
        <div className="flex min-w-0 items-center gap-2 text-sm font-bold text-[#111827]">
          <span className="truncate">{currentTab.name}</span>
          <span className="hidden shrink-0 text-[#6B7280] sm:inline">{currentTab.icon}</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <WalletBadge onClick={() => setWalletOpen(true)} />
        <WalletTopUpDialog open={walletOpen} onOpenChange={setWalletOpen} />

        <BackButton fallbackPath="/dashboard" className="touch-target h-11 w-11 p-0" />
        <SidebarTrigger className="touch-target h-11 w-11 p-0" />

        {profile ? (
          <>
            <div className="hidden min-w-0 max-w-[10rem] text-right md:block">
              <p className="truncate text-xs font-semibold text-[#111827]">{profile.full_name}</p>
              <p className="truncate text-[10px] font-medium text-[#6B7280]">{profile.email}</p>
            </div>
            <ProfilePictureModal
              src={profile.profile_picture_url}
              fallback={profile.full_name?.split(" ").map((n: string) => n[0]).join("").toUpperCase()}
              alt={profile.full_name}
              className="h-9 w-9 shrink-0"
            />
          </>
        ) : (
          <div className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-[#FFF7ED]" />
        )}
      </div>
    </header>
  );
}
