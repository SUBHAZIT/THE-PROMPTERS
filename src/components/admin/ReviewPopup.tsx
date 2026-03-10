import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, XCircle, Clock, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ReviewPopupProps {
  submission: any;
  questionImage: string | null;
  teamName: string;
  teamSection: string;
  onApprove: () => void;
  onReject: () => void;
  onClose: () => void;
}

export function ReviewPopup({ submission, questionImage, teamName, teamSection, onApprove, onReject, onClose }: ReviewPopupProps) {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="glass-panel neon-border rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-display text-xl text-primary">{submission.team_id}</h3>
              <p className="font-mono text-xs text-muted-foreground">{teamName} • Section {teamSection}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {new Date(submission.submitted_at).toLocaleTimeString()}
              </span>
              <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Side by side comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            {/* Given image */}
            <div className="space-y-2">
              <p className="font-mono text-xs text-muted-foreground uppercase tracking-wider">📺 Given Image (Projector)</p>
              <div className="border border-border rounded-xl overflow-hidden bg-secondary/50 aspect-square flex items-center justify-center">
                {questionImage ? (
                  <img src={questionImage} alt="Given" className="w-full h-full object-contain" />
                ) : (
                  <p className="font-mono text-xs text-muted-foreground">Text hint question</p>
                )}
              </div>
            </div>

            {/* Uploaded image */}
            <div className="space-y-2">
              <p className="font-mono text-xs text-muted-foreground uppercase tracking-wider">📤 Team Upload</p>
              <div className="border border-border rounded-xl overflow-hidden bg-secondary/50 aspect-square flex items-center justify-center">
                {submission.image_url ? (
                  <img src={submission.image_url} alt="Upload" className="w-full h-full object-contain" />
                ) : (
                  <p className="font-mono text-xs text-muted-foreground">No image uploaded</p>
                )}
              </div>
            </div>
          </div>

          {/* Prompt (for round 3/4) */}
          {submission.answer && (
            <div className="glass-panel p-4 rounded-xl mb-6">
              <p className="font-mono text-xs text-muted-foreground uppercase tracking-wider mb-2">AI Prompt Used</p>
              <p className="font-mono text-sm text-foreground">{submission.answer}</p>
            </div>
          )}

          {/* Status & Actions */}
          <div className="flex items-center justify-between">
            <span className={`font-mono text-sm px-3 py-1 rounded-full ${
              submission.admin_approved 
                ? 'bg-primary/20 text-primary' 
                : 'bg-destructive/20 text-destructive'
            }`}>
              {submission.admin_approved ? '✓ Approved' : '✗ Not Approved'}
            </span>
            <div className="flex gap-3">
              <Button 
                onClick={onReject} 
                variant="destructive" 
                className="font-mono"
                disabled={!submission.admin_approved}
              >
                <XCircle className="w-4 h-4 mr-2" /> Reject
              </Button>
              <Button 
                onClick={onApprove} 
                className="bg-primary text-primary-foreground font-mono"
                disabled={submission.admin_approved}
              >
                <CheckCircle className="w-4 h-4 mr-2" /> Approve
              </Button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
