import { motion } from 'framer-motion';
import { ShieldX } from 'lucide-react';

export function DisqualifiedOverlay() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-background/98 backdrop-blur-md"
    >
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', duration: 0.8 }}
        className="text-center max-w-md px-6"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.3, type: 'spring' }}
        >
          <ShieldX
            className="w-28 h-28 text-destructive mx-auto mb-6"
            style={{ filter: 'drop-shadow(0 0 30px hsl(var(--destructive)))' }}
          />
        </motion.div>
        <motion.h2
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="font-display text-5xl text-destructive uppercase mb-4"
          style={{ textShadow: '0 0 20px hsl(var(--destructive) / 0.5)' }}
        >
          Disqualified
        </motion.h2>
        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="font-mono text-muted-foreground"
        >
          Your team has been disqualified for violating competition rules.
          This decision is final.
        </motion.p>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="mt-8 p-4 rounded-lg border border-destructive/30 bg-destructive/10"
        >
          <p className="font-mono text-xs text-destructive/80">
            If you believe this is an error, please contact the event organizers.
          </p>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
