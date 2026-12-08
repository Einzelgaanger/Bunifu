import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { PageBlockSkeleton } from '@/components/ui/page-skeletons';
interface AdminGuardProps {
  children: React.ReactNode;
  /** System console requires super_admin. School admins are redirected. */
  requiredRole?: 'admin' | 'super_admin';
}

const AdminGuard = ({ children, requiredRole = 'super_admin' }: AdminGuardProps) => {
  const { user, loading, isDemo } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [checkingRole, setCheckingRole] = useState(true);

  useEffect(() => {
    const checkAdminAccess = async () => {
      if (loading) return;

      if (!user) {
        navigate('/admin/login');
        return;
      }

      // Never trust client-only / local demo sessions for admin (SEC-002)
      if (isDemo || user.app_metadata?.provider === 'demo') {
        toast({
          title: 'Access Denied',
          description: 'Admin requires a real authenticated account.',
          variant: 'destructive',
        });
        navigate('/admin/login');
        return;
      }

      try {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('role, university_id')
          .eq('user_id', user.id)
          .single();

        if (error) {
          console.error('Error checking admin role:', error);
          toast({
            title: "Error",
            description: "Failed to verify admin access.",
            variant: "destructive",
          });
          navigate('/admin/login');
          return;
        }

        if (!profile) {
          toast({
            title: "Access Denied",
            description: "No profile found. Please contact an administrator.",
            variant: "destructive",
          });
          navigate('/admin/login');
          return;
        }

        // School admin → dedicated portal
        if (profile.role === 'admin' && profile.university_id) {
          navigate('/school-admin');
          return;
        }

        const hasAccess =
          requiredRole === 'super_admin'
            ? profile.role === 'super_admin'
            : profile.role === 'admin' || profile.role === 'super_admin';

        if (!hasAccess) {
          toast({
            title: "Access Denied",
            description: "You need system admin privileges to access this page.",
            variant: "destructive",
          });
          navigate('/admin/login');
          return;
        }

        setCheckingRole(false);
      } catch (error) {
        console.error('Admin guard error:', error);
        toast({
          title: "Error",
          description: "Failed to verify admin access.",
          variant: "destructive",
        });
        navigate('/admin/login');
      }
    };

    checkAdminAccess();
  }, [user, loading, navigate, toast, requiredRole]);

  if (loading || checkingRole) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <PageBlockSkeleton />
      </div>
    );
  }

  return <>{children}</>;
};

export default AdminGuard;
