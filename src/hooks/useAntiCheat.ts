import { useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useTeamSession } from './useTeamSession';
import { toast } from '@/hooks/use-toast';

export function useAntiCheat() {
  const { session } = useTeamSession();

  const logActivity = useCallback(async (eventType: string, metadata?: Record<string, unknown>) => {
    if (!session) return;
    await supabase.from('activity_logs').insert([{
      team_id: session.teamId,
      event_type: eventType,
      metadata: (metadata || {}) as unknown as Record<string, never>,
    }]);
  }, [session]);

  useEffect(() => {
    if (!session) return;

    const handleViolation = async (type: string, details: any, message: string) => {
      toast({
        title: "Security Warning",
        description: message,
        variant: "destructive",
      });

      // Fetch the latest warning count from DB to avoid refresh bypass
      const { data } = await supabase
        .from('teams')
        .select('warning_count')
        .eq('team_id', session.teamId)
        .maybeSingle();
        
      const currentCount = (data?.warning_count || 0) + 1;
      
      logActivity(type, { ...details, warning: currentCount });
      
      if (currentCount >= 5) {
        logActivity('auto_disqualification', { reason: 'exceeded_warnings' });
        await supabase.from('teams').update({ 
          status: 'disqualified', 
          suspicious_flag: true, 
          warning_count: currentCount 
        }).eq('team_id', session.teamId);
      } else {
        await supabase.from('teams').update({ 
          warning_count: currentCount 
        }).eq('team_id', session.teamId);
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      handleViolation('right_click', {}, "Right-clicking is disabled during the competition. This has been logged as a warning.");
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i')) ||
        (e.ctrlKey && (e.key === 'U' || e.key === 'u')) ||
        e.key === 'F12'
      ) {
        e.preventDefault();
        handleViolation('inspect_attempt', { key: e.key }, "Developer tools are disabled. This attempt has been logged as a warning.");
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        logActivity('tab_switch');
      }
    };

    const handleBeforeUnload = () => {
      logActivity('page_refresh');
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [session, logActivity]);

  return { logActivity };
}
