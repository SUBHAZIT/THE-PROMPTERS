import { useState, useEffect, forwardRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface IntroVideoProps {
  onVideoEnd: () => void;
}

export const IntroVideo = forwardRef<HTMLDivElement, IntroVideoProps>(
  function IntroVideo({ onVideoEnd }, ref) {
    const [show, setShow] = useState(true);
    const [phase, setPhase] = useState(0);

    useEffect(() => {
      const timers = [
        setTimeout(() => setPhase(1), 800),
        setTimeout(() => setPhase(2), 2200),
        setTimeout(() => setPhase(3), 3600),
        setTimeout(() => handleEnd(), 5500),
      ];
      return () => timers.forEach(clearTimeout);
    }, []);

    const handleEnd = () => {
      setShow(false);
      setTimeout(onVideoEnd, 500);
    };

    const fadeScaleVariants = {
      hidden: { opacity: 0 },
      visible: {
        opacity: 1,
        transition: {
          duration: 1.2,
          ease: "easeInOut" as const,
        }
      },
      exit: {
        opacity: 0,
        transition: {
          duration: 0.8,
          ease: "easeIn" as const,
        }
      }
    };

    return (
      <AnimatePresence>
        {show && (
          <motion.div
            ref={ref}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-background flex flex-col items-center justify-center overflow-hidden"
          >
            {/* Background effects */}
            <div className="absolute inset-0 grid-bg scanline opacity-30" />

            {/* Main content */}
            <div className="relative z-10 flex flex-col items-center gap-8">
              {/* TEXIBITION 2K26 */}
              {phase >= 1 && (
                <motion.div
                  variants={fadeScaleVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="flex flex-wrap justify-center gap-2 px-4"
                >
                  <span className="font-display text-4xl sm:text-5xl md:text-6xl font-bold text-primary neon-glow">
                    TEXIBITION 2K26
                  </span>
                </motion.div>
              )}

              {/* PRESENTS */}
              {phase >= 2 && (
                <motion.div
                  variants={fadeScaleVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="font-mono text-lg sm:text-xl text-primary neon-glow tracking-[0.5em] uppercase"
                >
                  PRESENTS
                </motion.div>
              )}

              {/* THE PROMPTERS */}
              {phase >= 3 && (
                <motion.div
                  variants={fadeScaleVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="relative"
                >
                  <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-black uppercase text-primary neon-glow">
                    The Prompters
                  </h1>
                </motion.div>
              )}
            </div>

            {/* Skip button */}
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              onClick={handleEnd}
              className="absolute bottom-8 right-8 font-mono text-xs text-muted-foreground hover:text-primary px-4 py-2 glass-panel rounded-lg transition-colors hover:scale-105"
            >
              Skip →
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }
);
