import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useTeamSession } from '@/hooks/useTeamSession';
import { CircularTimer } from './CircularTimer';
import { useServerTimer } from '@/hooks/useServerTimer';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Upload, Check, Camera, Link, X, ImageIcon } from 'lucide-react';
import { compressImage } from '@/lib/imageCompression';

interface ImageUploadQuestionProps {
  roundNumber: number;
  questionNumber: number;
  totalQuestions: number;
  questionStartedAt: string | null;
  timerSeconds: number;
  questionText?: string | null;
  showPromptField?: boolean;
  onSubmitted: () => void;
}

export function ImageUploadQuestion({
  roundNumber,
  questionNumber,
  totalQuestions,
  questionStartedAt,
  timerSeconds,
  questionText,
  showPromptField = false,
  onSubmitted,
}: ImageUploadQuestionProps) {
  const { session } = useTeamSession();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [uploadMode, setUploadMode] = useState<'file' | 'link'>('file');
  const [promptText, setPromptText] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const submittedRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  const { timeLeft, isExpired } = useServerTimer({
    questionStartedAt,
    timerSeconds,
    isActive: true,
  });

  useEffect(() => {
    setImageFile(null);
    setImagePreview(null);
    setImageUrl('');
    setPromptText('');
    setSubmitted(false);
    submittedRef.current = false;
    setUploading(false);
    setUploadMode('file');
    setIsDragging(false);
  }, [questionNumber, roundNumber]);

  useEffect(() => {
    if (!session) return;
    supabase
      .from('submissions')
      .select('id')
      .eq('team_id', session.teamId)
      .eq('round_number', roundNumber)
      .eq('question_number', questionNumber)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setSubmitted(true);
          submittedRef.current = true;
        }
      });
  }, [session, roundNumber, questionNumber]);

  const processFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const compressed = await compressImage(file);
    setImageFile(compressed);
    setImagePreview(URL.createObjectURL(compressed));
    setImageUrl('');
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setUploadMode('file');
      processFile(file);
    }
  }, [processFile]);

  const handleUrlPreview = () => {
    const trimmed = imageUrl.trim();
    if (trimmed) {
      setImagePreview(trimmed);
      setImageFile(null);
    }
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setImageUrl('');
  };

  const handleSubmit = async () => {
    if (!session || submittedRef.current) return;

    const hasImage = imageFile || (uploadMode === 'link' && imageUrl.trim());

    if (!hasImage) {
      submittedRef.current = true;
      await supabase.from('submissions').insert([{
        team_id: session.teamId,
        round_number: roundNumber,
        question_number: questionNumber,
        answer: promptText || null,
        image_url: null,
        is_correct: false,
        score: 0,
      }]);
      setSubmitted(true);
      onSubmitted();
      return;
    }

    setUploading(true);
    submittedRef.current = true;

    let finalImageUrl: string | null = null;

    if (uploadMode === 'link' && imageUrl.trim()) {
      finalImageUrl = imageUrl.trim();
    } else if (imageFile) {
      const ext = imageFile.name.split('.').pop();
      const path = `r${roundNumber}/q${questionNumber}/${session.teamId}_${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('competition-images')
        .upload(path, imageFile, { upsert: true });

      if (uploadError) {
        submittedRef.current = false;
        setUploading(false);
        return;
      }

      const { data: urlData } = supabase.storage
        .from('competition-images')
        .getPublicUrl(path);

      finalImageUrl = urlData.publicUrl;
    }

    await supabase.from('submissions').insert([{
      team_id: session.teamId,
      round_number: roundNumber,
      question_number: questionNumber,
      answer: promptText || null,
      image_url: finalImageUrl,
      is_correct: false,
      score: 0,
    }]);

    setSubmitted(true);
    setUploading(false);
    onSubmitted();
  };

  useEffect(() => {
    if (isExpired && !submittedRef.current) {
      handleSubmit();
    }
  }, [isExpired]);

  const hasValidImage = imageFile || (uploadMode === 'link' && imageUrl.trim());

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center gap-6 w-full max-w-2xl mx-auto"
    >
      <div className="flex items-center justify-between w-full">
        <span className="font-mono text-sm text-muted-foreground">
          Question {questionNumber}/{totalQuestions}
        </span>
        <CircularTimer timeLeft={timeLeft} totalTime={timerSeconds} />
      </div>

      {questionText && (
        <div className="glass-panel neon-border p-6 w-full rounded-xl">
          <p className="font-mono text-xs text-muted-foreground uppercase tracking-wider mb-2">Hint</p>
          <h3 className="font-display text-xl text-center text-foreground">{questionText}</h3>
        </div>
      )}

      <div className="glass-panel p-4 w-full rounded-xl text-center">
        <p className="font-mono text-xs text-muted-foreground mb-1">📺 Look at the projector screen for the image</p>
        <p className="font-mono text-xs text-primary">Search & upload the matching image below</p>
      </div>

      {!submitted ? (
        <div className="w-full space-y-4">
          {/* Upload mode toggle */}
          <div className="flex rounded-lg overflow-hidden border border-border">
            <button
              onClick={() => setUploadMode('file')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 font-mono text-xs transition-colors ${
                uploadMode === 'file'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-muted-foreground hover:text-foreground'
              }`}
            >
              <Camera className="w-4 h-4" /> Upload File
            </button>
            <button
              onClick={() => setUploadMode('link')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 font-mono text-xs transition-colors ${
                uploadMode === 'link'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-muted-foreground hover:text-foreground'
              }`}
            >
              <Link className="w-4 h-4" /> Paste Link
            </button>
          </div>

          {uploadMode === 'file' ? (
            /* File upload with drag & drop */
            <div
              ref={dropZoneRef}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`glass-panel neon-border p-6 rounded-xl text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-primary bg-primary/10 scale-[1.02]'
                  : 'hover:border-primary/60'
              }`}
            >
              {imagePreview ? (
                <div className="space-y-3 relative">
                  <img src={imagePreview} alt="Preview" className="max-h-[200px] mx-auto rounded-lg object-contain" />
                  <p className="font-mono text-xs text-muted-foreground">{imageFile?.name}</p>
                  <button
                    onClick={(e) => { e.stopPropagation(); clearImage(); }}
                    className="absolute top-0 right-0 p-1 rounded-full bg-destructive/80 text-destructive-foreground hover:bg-destructive"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 py-6">
                  <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors ${
                    isDragging ? 'bg-primary/20' : 'bg-primary/10'
                  }`}>
                    <Upload className={`w-8 h-8 ${isDragging ? 'text-primary animate-bounce' : 'text-primary'}`} />
                  </div>
                  <span className="font-mono text-sm text-muted-foreground">
                    {isDragging ? 'Drop image here!' : 'Tap to upload or drag & drop'}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground/60">JPG, PNG, WEBP supported</span>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
                disabled={isExpired || submitted}
              />
            </div>
          ) : (
            /* Link upload */
            <div className="glass-panel neon-border p-6 rounded-xl space-y-3">
              <div className="flex gap-2">
                <Input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  onBlur={handleUrlPreview}
                  onKeyDown={(e) => e.key === 'Enter' && handleUrlPreview()}
                  placeholder="Paste image URL here..."
                  disabled={isExpired}
                  className="bg-secondary border-border font-mono text-sm"
                />
                {imageUrl && (
                  <button
                    onClick={clearImage}
                    className="p-2 rounded-md bg-destructive/80 text-destructive-foreground hover:bg-destructive shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {imagePreview && uploadMode === 'link' ? (
                <div className="relative">
                  <img
                    src={imagePreview}
                    alt="URL Preview"
                    className="max-h-[200px] mx-auto rounded-lg object-contain"
                    onError={() => setImagePreview(null)}
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 py-4 text-muted-foreground">
                  <ImageIcon className="w-10 h-10 opacity-40" />
                  <span className="font-mono text-xs">Image preview will appear here</span>
                </div>
              )}
            </div>
          )}

          {showPromptField && (
            <Textarea
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              placeholder="Enter the AI prompt you used..."
              disabled={isExpired}
              className="bg-secondary border-border font-mono min-h-[80px]"
            />
          )}

          <Button
            onClick={handleSubmit}
            disabled={!hasValidImage || isExpired || uploading}
            className="w-full bg-primary text-primary-foreground font-display uppercase tracking-wider text-lg py-6 hover:shadow-[0_0_30px_hsl(var(--primary)/0.5)]"
          >
            {uploading ? (
              <span className="flex items-center gap-2">
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full" />
                Uploading...
              </span>
            ) : (
              <span className="flex items-center gap-2"><Upload className="w-5 h-5" /> Submit Image</span>
            )}
          </Button>
        </div>
      ) : (
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="glass-panel neon-border p-8 rounded-xl text-center w-full"
        >
          <Check className="w-12 h-12 text-primary mx-auto mb-3" />
          <p className="font-display text-xl text-primary neon-glow">Image Submitted!</p>
          <p className="font-mono text-sm text-muted-foreground mt-2">Waiting for next question...</p>
        </motion.div>
      )}
    </motion.div>
  );
}
