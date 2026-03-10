import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';
import { useState } from 'react';

interface WarningNoticeProps {
  warningCount: number;
}

export function WarningNotice({ warningCount }: WarningNoticeProps) {
  const [dismissed, setDismissed] = useState(false);

  if (warningCount === 0 || dismissed) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className={`mx-4 mt-4 p-4 rounded-lg border flex items-center gap-3 relative ${
          warningCount >= 5
            ? 'bg-destructive/20 border-destructive/50 text-destructive'
            : warningCount >= 3
            ? 'bg-accent/20 border-accent/50 text-accent'
            : 'bg-primary/10 border-primary/30 text-primary'
        }`}
      >
        <AlertTriangle className="w-5 h-5 flex-shrink-0" />
        <div className="flex-1">
          <p className="font-display text-sm uppercase tracking-wider">
            {warningCount >= 5 ? 'DISQUALIFIED' : `Warning ${warningCount}/5`}
          </p>
          <p className="font-mono text-xs opacity-80 mt-1">
            {warningCount >= 5
              ? 'Your team has been disqualified for suspicious activity.'
              : `You have ${5 - warningCount} warning(s) remaining. Using developer tools or right-clicking will result in disqualification.`}
          </p>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="p-1 rounded-full hover:bg-background/30 transition-colors flex-shrink-0"
          aria-label="Dismiss warning"
        >
          <X className="w-4 h-4" />
        </button>
      </motion.div>
    </AnimatePresence>
  );
}
