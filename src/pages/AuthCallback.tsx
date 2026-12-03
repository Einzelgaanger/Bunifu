import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import { PageBlockSkeleton } from '@/components/ui/page-skeletons';

const AuthCallback = () => {
  const navigate = useNavigate();
  const hasHandledRef = useRef(false);

  useEffect(() => {
    if (hasHandledRef.current) return;
    hasHandledRef.current = true;

    const handleAuthCallback = async () => {
      try {
        const url = new URL(window.location.href);
        const code = url.searchParams.get('code');
        const accessTokenInHash = window.location.hash.includes('access_token=');

        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
        }

        let { data: { session } } = await supabase.auth.getSession();
        if (!session && accessTokenInHash) {
          const { data, error } = await supabase.auth.getSession();
          if (error) throw error;
          session = data.session;
        }

        if (Capacitor.isNativePlatform()) {
          try {
            const { Browser } = await import('@capacitor/browser');
            await Browser.close();
          } catch {
            // Browser may already be closed
          }
        }

        const authUser = session?.user;
        if (!authUser) {
          navigate('/login');
          return;
        }

        // Check if user has a profile, create one if they don't
        const { data: existingProfile, error: profileError } = await supabase
          .from('profiles')
          .select('id')
          .eq('user_id', authUser.id)
          .maybeSingle();

        if (profileError) {
          console.error('Error checking profile:', profileError);
          navigate('/login');
          return;
        }

        if (!existingProfile) {
          // New user - send to role picker
          console.log('No profile found, redirecting to role picker');
          navigate('/role-picker');
          return;
        }

        // Existing user - route based on role
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('user_id', authUser.id)
          .single();

        if (profile?.role === 'employer') {
          navigate('/employer-portal');
        } else {
          navigate('/dashboard');
        }
      } catch (error) {
        console.error('Auth callback error:', error);
        navigate('/login');
      }
    };

    void handleAuthCallback();
  }, [navigate]);

  return (
    <div className="min-h-dvh bg-white flex items-center justify-center">
      <PageBlockSkeleton />
    </div>
  );
};

export default AuthCallback;