import { useEffect } from "react";
import { Award, Briefcase, GraduationCap, Users } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { WelcomeSection } from "@/components/dashboard/WelcomeSection";
import { WallOfFameSection } from "@/components/dashboard/WallOfFameSection";
import { UpcomingSection } from "@/components/dashboard/UpcomingSection";
import { DashboardInsights } from "@/components/dashboard/DashboardInsights";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ProgressiveReveal } from "@/components/ui/ProgressiveReveal";

const Dashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  // Debug logging
  console.log('Dashboard render:', { user });

  useEffect(() => {
    if (user) {
      console.log('Dashboard: User authenticated, tracking daily visit...');
      // Track daily visit in background (non-blocking)
      trackDailyVisit();
    } else {
      console.log('Dashboard: No user authenticated');
    }
  }, [user]);

  const trackDailyVisit = async () => {
    try {
      const { error: visitError } = await supabase
        .from('daily_visits')
        .upsert({
          user_id: user?.id,
          visit_date: new Date().toISOString().split('T')[0]
        }, {
          onConflict: 'user_id,visit_date'
        });

      if (visitError) {
        console.warn('Daily visits table not available:', visitError);
        return;
      }

      // Award points for daily visit
      const { error: pointsError } = await supabase.rpc('update_user_points', {
        user_uuid: user?.id,
        points_change: 2
      });

      if (pointsError) {
        console.warn('Points update not available:', pointsError);
      }
    } catch (error) {
      console.error('Error tracking daily visit:', error);
    }
  };

  return (
    <AppLayout>
      <div className="portal-page animate-fade-in">
        <PageHeader
          title="Dashboard"
          subtitle="Your campus overview — learning, collaboration, and next steps."
        />
        <div className="portal-metrics">
          <StatCard label="Learning" value="Masomo" icon={GraduationCap} accent="lime" />
          <StatCard label="Community" value="Ukumbi" icon={Users} accent="forest" />
          <StatCard label="Careers" value="Ajira" icon={Briefcase} accent="gold" />
          <StatCard label="Proof" value="Sifa" icon={Award} accent="lime" />
        </div>
        <ProgressiveReveal staggerIndex={0}>
          <WelcomeSection />
        </ProgressiveReveal>
        <ProgressiveReveal staggerIndex={1}>
          <DashboardInsights />
        </ProgressiveReveal>
        <ProgressiveReveal staggerIndex={2}>
          <WallOfFameSection />
        </ProgressiveReveal>
        <ProgressiveReveal staggerIndex={3}>
          <UpcomingSection />
        </ProgressiveReveal>
      </div>
    </AppLayout>
  );
};

export default Dashboard;