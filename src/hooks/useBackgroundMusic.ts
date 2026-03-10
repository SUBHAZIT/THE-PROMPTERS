import { useState, useEffect, useRef, useCallback } from 'react';

export function useBackgroundMusic() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const audio = new Audio('/bg-music.mp3');
    audio.volume = 0.3;
    audioRef.current = audio;

    // When metadata loads, set up looping of last 5 seconds
    audio.addEventListener('loadedmetadata', () => {
      if (audio.duration > 5) {
        audio.currentTime = audio.duration - 5;
      }
    });

    // Loop: when ended, restart from last 5 seconds
    audio.addEventListener('ended', () => {
      if (audio.duration > 5) {
        audio.currentTime = audio.duration - 5;
      } else {
        audio.currentTime = 0;
      }
      audio.play().catch(() => {});
    });

    return () => {
      audio.pause();
      audio.src = '';
    };
  }, []);

  const play = useCallback(() => {
    if (audioRef.current && !isPlaying) {
      audioRef.current.play().catch(() => {});
      setIsPlaying(true);
    }
  }, [isPlaying]);

  const toggleMute = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.muted = !audioRef.current.muted;
      setIsMuted(!isMuted);
    }
  }, [isMuted]);

  return { isMuted, toggleMute, play, isPlaying };
}
