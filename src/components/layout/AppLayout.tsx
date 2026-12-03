import { useState, useEffect, createContext, useContext } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Sidebar } from "@/components/layout/Sidebar";
import { ClientHeader } from "@/components/layout/ClientHeader";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { useIsMobile } from "@/hooks/use-mobile";
import { SidebarProvider } from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { AppShellSkeleton } from "@/components/ui/page-skeletons";
import { BRAND_IMAGES, isDemoEmail, DEMO_ACCOUNTS } from "@/lib/brand";
import { buildDemoProfile, getLocalDemoAccount } from "@/lib/demoSession";

interface AppLayoutProps {
  children: React.ReactNode;
  showHeader?: boolean;
  HeaderComponent?: React.ComponentType<{ profile: any }>;
}

// Create context for profile data
const ProfileContext = createContext<any>(null);

export const useProfile = () => {
  const context = useContext(ProfileContext);
  if (context === undefined) {
    throw new Error('useProfile must be used within AppLayout');
  }
  return context;
};

export function AppLayout({ children, showHeader = false, HeaderComponent }: AppLayoutProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchProfile();
    } else {
      // User logged out, clear profile and set loading to false
      setProfile(null);
      setLoading(false);
    }
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;

    const demoAccount =
      getLocalDemoAccount() ||
      (isDemoEmail(user.email)
        ? DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === user.email!.toLowerCase())
        : null);

    if (demoAccount && (getLocalDemoAccount() || user.app_metadata?.provider === "demo")) {
      setProfile(buildDemoProfile(demoAccount));
      setLoading(false);
      return;
    }
    
    try {
      // Use maybeSingle instead of single to handle missing profiles gracefully
      let { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      // Handle RLS errors (406) or missing profiles
      if (profileError || !profileData) {
        console.log('Profile not found or RLS blocking, attempting to create profile...');
        
        // Try to create a basic profile
        const { error: createError } = await supabase
          .from('profiles')
          .upsert({
            user_id: user.id,
            full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
            email: user.email || '',
            role: 'student',
            points: 0,
            rank: 'bronze'
          }, {
            onConflict: 'user_id'
          });
        
        if (createError) {
          console.error('Error creating profile:', createError);
          // Set a minimal profile object to prevent infinite loading
          setProfile({
            user_id: user.id,
            full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
            email: user.email || '',
            role: 'student',
            points: 0,
            rank: 'bronze'
          });
          setLoading(false);
          return;
        }
        
        // Retry fetching after creation
        const { data: newProfile, error: retryError } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();
        
        if (!retryError && newProfile) {
          profileData = newProfile;
        } else {
          // Fallback to minimal profile if retry fails
          setProfile({
            user_id: user.id,
            full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
            email: user.email || '',
            role: 'student',
            points: 0,
            rank: 'bronze'
          });
          setLoading(false);
          return;
        }
      }

      // If user has no class_id, set profile without class data
      if (!profileData || !profileData.class_id) {
        setProfile(profileData || {
          user_id: user.id,
          full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
          email: user.email || '',
          role: 'student',
          points: 0,
          rank: 'bronze'
        });
        setLoading(false);
        return;
      }

      // Try to fetch class data separately (optional)
      try {
        const { data: classData, error: classError } = await supabase
          .from('classes')
          .select('*')
          .eq('id', profileData.class_id)
          .single();

        if (classError) {
          console.warn('Error fetching class data:', classError);
          // Set profile without class data if class fetch fails
          setProfile(profileData);
        } else {
          // Combine profile and class data
          setProfile({
            ...profileData,
            classes: classData
          });
        }
      } catch (classError) {
        console.warn('Error fetching class data:', classError);
        setProfile(profileData);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <AppShellSkeleton />;
  }

  return (
    <ProfileContext.Provider value={profile}>
      <SidebarProvider>
        <div className="portal-shell relative flex h-[100dvh] w-full overflow-hidden">
          <div className="portal-backdrop" aria-hidden>
            <img
              src={BRAND_IMAGES.portalBackdrop}
              alt=""
              className="portal-backdrop__media"
            />
            <div className="portal-backdrop__veil" />
          </div>
          <Sidebar profile={profile} />
          <main className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden p-2 sm:p-3 lg:p-4">
            <div className="content-canvas flex min-h-0 flex-1 flex-col overflow-hidden">
              <ClientHeader />
              <div
                className={`portal-page flex-1 min-w-0 overflow-y-auto overflow-x-clip scroll-touch p-3 sm:p-4 ${
                  isMobile
                    ? "pb-[calc(var(--tab-bar-h)+var(--safe-area-bottom)+0.75rem)]"
                    : ""
                }`}
              >
                {children}
              </div>
            </div>
            <MobileBottomNav />
          </main>
        </div>
      </SidebarProvider>
    </ProfileContext.Provider>
  );
}
