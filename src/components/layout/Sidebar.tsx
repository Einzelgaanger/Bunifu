import { Info, User, Shield, LogOut, UserCircle, MessageCircle, Calendar, Briefcase, Mail, GraduationCap as MasomoIcon, Users, Award, Brain, Wallet } from "lucide-react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  Sidebar as SidebarComponent,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import Logo from "@/components/ui/Logo";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useNotifications } from "@/hooks/useNotifications";
import { NotificationBadge } from "@/components/ui/NotificationBadge";

interface SidebarProps {
  profile: any;
}

export function Sidebar({ profile }: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { notifications } = useNotifications();
  const { setOpenMobile } = useSidebar();

  const getNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    `sidebar-nav-link ${isActive ? "active" : ""}`;

  const handleNavClick = (path: string) => {
    // If clicking on the same page, close the sidebar
    if (location.pathname === path) {
      setOpenMobile(false);
    }
  };

  const handleLogout = async () => {
    try {
      // Clear all storage immediately
      localStorage.clear();
      sessionStorage.clear();
      
      // Try multiple logout methods for OAuth
      try {
        await supabase.auth.signOut({ scope: 'global' });
      } catch (e) {
        console.log('Global logout failed, trying local:', e);
        try {
          await supabase.auth.signOut();
        } catch (e2) {
          console.log('Local logout also failed:', e2);
        }
      }
      
      toast({
        title: "Logged Out",
        description: "You have been successfully logged out.",
      });
      
      // Force complete page reload to clear all state
      setTimeout(() => {
        window.location.replace('/');
      }, 100);
      
    } catch (error) {
      console.error('Error logging out:', error);
      
      // Clear everything and force reload
      localStorage.clear();
      sessionStorage.clear();
      
      toast({
        title: "Logged Out",
        description: "You have been logged out.",
      });
      
      // Force complete page reload
      setTimeout(() => {
        window.location.replace('/');
      }, 100);
    }
  };

  return (
    <SidebarComponent className="sidebar-glass m-2 w-[15.5rem] overflow-hidden border-0 text-[#111827] xl:w-64 !bg-white">
      <SidebarHeader className="p-4 border-b border-[#111827]/10">
        <div className="flex items-center justify-center">
          <Logo size="md" showText={true} />
        </div>
      </SidebarHeader>

      <SidebarContent className="flex flex-col h-full overflow-hidden">
        {/* Main Navigation Section */}
        <div className="flex-1 overflow-hidden">
          <SidebarGroup>
            <SidebarGroupContent className="overflow-hidden">
              <SidebarMenu className="space-y-1">
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to="/dashboard" 
                      className={getNavLinkClass}
                      onClick={() => handleNavClick("/dashboard")}
                    >
                      <User className="h-4 w-4" />
                      <span>Dashboard</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to="/masomo" 
                      className={getNavLinkClass}
                      onClick={() => handleNavClick("/masomo")}
                    >
                      <div className="relative">
                        <MasomoIcon className="h-4 w-4" />
                        <NotificationBadge 
                          count={notifications.masomo} 
                          onClick={() => navigate('/masomo')}
                        />
                      </div>
                      <span>Masomo</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to="/ukumbi" 
                      className={getNavLinkClass}
                      onClick={() => handleNavClick("/ukumbi")}
                    >
                      <div className="relative">
                        <MessageCircle className="h-4 w-4" />
                        <NotificationBadge 
                          count={notifications.ukumbi} 
                          onClick={() => navigate('/ukumbi')}
                        />
                      </div>
                      <span>Ukumbi</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to="/events" 
                      className={getNavLinkClass}
                      onClick={() => handleNavClick("/events")}
                    >
                      <div className="relative">
                        <Calendar className="h-4 w-4" />
                        <NotificationBadge 
                          count={notifications.tukio} 
                          onClick={() => navigate('/events')}
                        />
                      </div>
                      <span>Tukio</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to="/ajira" 
                      className={getNavLinkClass}
                      onClick={() => handleNavClick("/ajira")}
                    >
                      <div className="relative">
                        <Briefcase className="h-4 w-4" />
                        <NotificationBadge 
                          count={notifications.ajira} 
                          onClick={() => navigate('/ajira')}
                        />
                      </div>
                      <span>Ajira</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to="/sifa" 
                      className={getNavLinkClass}
                      onClick={() => handleNavClick("/sifa")}
                    >
                      <Award className="h-4 w-4" />
                      <span>Sifa</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to="/insights" 
                      className={getNavLinkClass}
                      onClick={() => handleNavClick("/insights")}
                    >
                      <Brain className="h-4 w-4" />
                      <span>Maarifa</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to="/inbox" 
                      className={getNavLinkClass}
                      onClick={() => handleNavClick("/inbox")}
                    >
                      <div className="relative">
                        <Mail className="h-4 w-4" />
                        <NotificationBadge 
                          count={notifications.inbox} 
                          onClick={() => navigate('/inbox')}
                        />
                      </div>
                      <span>Inbox</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to="/alumni" 
                      className={getNavLinkClass}
                      onClick={() => handleNavClick("/alumni")}
                    >
                      <div className="relative">
                        <Users className="h-4 w-4" />
                        <NotificationBadge 
                          count={notifications.alumni} 
                          onClick={() => navigate('/alumni')}
                        />
                      </div>
                      <span>Alumni</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                {profile && ['admin', 'super_admin'].includes(profile.role) && (
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <NavLink 
                        to="/admin" 
                        className={getNavLinkClass}
                        onClick={() => handleNavClick("/admin")}
                      >
                        <Shield className="h-4 w-4" />
                        <span>Admin Panel</span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )}
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to={`/profile/${profile?.user_id}`} 
                      className={getNavLinkClass}
                      onClick={() => handleNavClick(`/profile/${profile?.user_id}`)}
                    >
                      <UserCircle className="h-4 w-4" />
                      <span>My Profile</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to="/wallet" 
                      className={getNavLinkClass}
                      onClick={() => handleNavClick("/wallet")}
                    >
                      <Wallet className="h-4 w-4" />
                      <span>Credits Wallet</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to="/info" 
                      className={getNavLinkClass}
                      onClick={() => handleNavClick("/info")}
                    >
                      <Info className="h-4 w-4" />
                      <span>Info</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </div>

        {/* Bottom Section - Logout button right above profile */}
        <div className="flex-shrink-0">
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <Button
                      variant="ghost"
                      className="sidebar-nav-link w-full justify-start !text-red-600 hover:!bg-red-50 hover:!text-red-700"
                      onClick={handleLogout}
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Logout</span>
                    </Button>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </div>
      </SidebarContent>

      <SidebarFooter className="p-3 border-t border-[#111827]/10">
        {profile ? (
          <div className="flex items-center gap-3 rounded-xl bg-[#FFF7ED] p-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#2563EB] text-sm font-bold text-white">
              {profile.full_name?.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase() || "B"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#111827] truncate">{profile.full_name}</p>
              <p className="text-[11px] text-[#6B7280] truncate">{profile.email}</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-xl bg-[#FFF7ED] p-2.5">
            <div className="h-9 w-9 rounded-md bg-[#FFEDD5] animate-pulse" />
            <div className="flex-1 min-w-0 space-y-1">
              <div className="h-3 bg-[#FFEDD5] rounded animate-pulse" />
              <div className="h-2.5 bg-[#FFEDD5] rounded animate-pulse w-3/4" />
            </div>
          </div>
        )}
      </SidebarFooter>
      </SidebarComponent>
  );
}