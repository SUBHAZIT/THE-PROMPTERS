import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface RoundState {
  round_number: number;
  status: string;
  current_question: number | null;
  question_started_at: string | null;
  started_at: string | null;
  ended_at: string | null;
}

export function useRoundState() {
  const [rounds, setRounds] = useState<RoundState[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRounds = async () => {
    const { data } = await supabase
      .from('round_state')
      .select('*')
      .order('round_number');
    if (data) setRounds(data as RoundState[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchRounds();

    const channel = supabase
      .channel('round_state_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'round_state' }, () => {
        fetchRounds();
      })
      .subscribe();

    // Backup poll every 3s for reliability with 220 participants
    const interval = setInterval(fetchRounds, 3000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, []);

  // Active round = countdown or active. If none, show the last completed round briefly.
  const activeRound = rounds.find(r => r.status === 'active' || r.status === 'countdown')
    || rounds.filter(r => r.status === 'completed').pop()
    || null;

  return { rounds, activeRound, loading, refetch: fetchRounds };
}
