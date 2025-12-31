import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { Auth } from './components/Auth';
import { AdminDashboard } from './components/AdminDashboard';
import { WorkerDashboard } from './components/WorkerDashboard';
import { SetupGuide } from './components/SetupGuide';
import { supabase, isSupabaseConfigured } from './services/supabase';
import { Profile } from './types';
import { Copy, AlertTriangle } from 'lucide-react';

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        // 1. Check Config
        if (!isSupabaseConfigured || !supabase) {
          setLoading(false);
          return;
        }

        // 2. Check Session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
           console.error("Session Error:", sessionError);
           // Don't crash, just let them login again
           setLoading(false);
           return;
        }

        setSession(session);
        if (session) {
          await fetchProfile(session.user.id);
        } else {
          setLoading(false);
        }

        // 3. Listen for changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
          setSession(session);
          if (session) {
             fetchProfile(session.user.id);
          } else {
            setProfile(null);
            setLoading(false);
          }
        });

        return () => subscription.unsubscribe();

      } catch (err: any) {
        console.error("Critical App Init Error:", err);
        setError(err.message || "Failed to initialize application");
        setLoading(false);
      }
    };

    init();
  }, []);

  const fetchProfile = async (userId: string) => {
    if (!supabase) return;
    
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
      }
      
      setProfile(data as Profile);
    } catch (e) {
      console.error("Profile fetch exception", e);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    if (supabase) await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  };

  if (error) {
    return (
      <div className="min-h-screen bg-industrial-900 flex items-center justify-center p-4">
        <div className="bg-red-900/20 border border-red-500/50 p-6 max-w-md text-center text-red-200">
          <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-red-500" />
          <h2 className="text-xl font-bold mb-2">System Error</h2>
          <p className="mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium"
          >
            Reload System
          </button>
        </div>
      </div>
    );
  }

  if (!isSupabaseConfigured) {
    return <SetupGuide />;
  }

  if (loading) {
    return (
      <div className="h-screen w-screen bg-industrial-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          <div className="text-industrial-400 font-mono animate-pulse">INITIALIZING CORE...</div>
        </div>
      </div>
    );
  }

  if (!session) {
    return <Auth />;
  }

  // If logged in but no profile found
  if (session && !profile) {
     return (
       <div className="h-screen bg-industrial-900 flex flex-col items-center justify-center text-white p-4">
         <div className="text-xl mb-4 font-bold text-red-400">ACCESS DENIED: NO PROFILE</div>
         <p className="text-gray-400 mb-4">Your User ID exists but has no assigned Worker Profile.</p>
         
         <div className="mt-4 p-6 bg-industrial-800 border border-industrial-700 max-w-md text-center">
            <h3 className="text-yellow-500 font-bold mb-2">Setup Required</h3>
            <p className="text-sm text-gray-400 mb-4">
              Please check the Database Setup Guide to create the necessary tables and triggers.
            </p>
             <button 
              onClick={() => {
                alert("Check components/SetupGuide.tsx for the SQL Schema required.");
              }}
              className="flex items-center justify-center gap-2 w-full py-2 bg-industrial-700 hover:bg-industrial-600 text-white text-sm transition-colors border border-industrial-600"
            >
              <Copy className="w-4 h-4" /> View Setup SQL
            </button>
         </div>

         <button onClick={handleLogout} className="text-blue-400 hover:underline mt-8">Sign Out</button>
       </div>
     )
  }

  return (
    <Layout profile={profile} onLogout={handleLogout}>
      {profile?.role === 'admin' ? (
        <AdminDashboard />
      ) : (
        <WorkerDashboard profile={profile!} />
      )}
    </Layout>
  );
}