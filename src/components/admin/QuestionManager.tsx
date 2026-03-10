import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, Image, FileText, Cpu, LayoutGrid } from 'lucide-react';

interface QuestionManagerProps {
  questions: any[];
  onRefresh: () => void;
}

const roundConfig: Record<number, { label: string; types: string[]; defaultTimer: number }> = {
  1: { label: 'Round 1 – Image Search', types: ['image_recognition', 'text_hint', 'image_mcq'], defaultTimer: 10 },
  2: { label: 'Round 2 – Hints + Search', types: ['image_recognition', 'text_hint', 'image_mcq'], defaultTimer: 25 },
  3: { label: 'Round 3 – AI Recreation', types: ['image_recognition', 'text_hint', 'image_mcq'], defaultTimer: 300 },
  4: { label: 'Final Round', types: ['image_recognition', 'text_hint', 'image_mcq'], defaultTimer: 300 },
};

const MAX_QUESTIONS = 10;

export function QuestionManager({ questions, onRefresh }: QuestionManagerProps) {
  const [selectedRound, setSelectedRound] = useState(1);
  const [newQ, setNewQ] = useState({
    question_text: '', question_type: 'image_search', timer_seconds: 10, image_url: '',
    mcq_images: ['', '', '', ''] as string[],
    correct_option: 'A' as string,
  });

  const cfg = roundConfig[selectedRound];
  const roundQuestions = questions.filter(q => q.round_number === selectedRound).sort((a, b) => a.question_number - b.question_number);
  const nextQNum = roundQuestions.length > 0 ? Math.max(...roundQuestions.map(q => q.question_number)) + 1 : 1;

  const handleImageUpload = async (file: File, target: 'main' | number) => {
    const path = `questions/${Date.now()}_${file.name}`;
    await supabase.storage.from('competition-images').upload(path, file);
    const { data } = supabase.storage.from('competition-images').getPublicUrl(path);
    if (target === 'main') {
      setNewQ(prev => ({ ...prev, image_url: data.publicUrl }));
    } else {
      setNewQ(prev => {
        const imgs = [...prev.mcq_images];
        imgs[target] = data.publicUrl;
        return { ...prev, mcq_images: imgs };
      });
    }
  };

  const addQuestion = async () => {
    const isMcq = newQ.question_type === 'image_mcq';
    const insertData = {
      round_number: selectedRound,
      question_number: nextQNum,
      question_text: newQ.question_text || null,
      question_type: newQ.question_type,
      correct_answer: isMcq ? newQ.correct_option : null,
      timer_seconds: newQ.timer_seconds,
      image_url: isMcq ? null : (newQ.image_url || null),
      options: isMcq ? { A: newQ.mcq_images[0], B: newQ.mcq_images[1], C: newQ.mcq_images[2], D: newQ.mcq_images[3] } : null,
    };
    console.log('Inserting question:', insertData);
    const { data, error } = await supabase.from('questions').insert([insertData]).select();
    if (error) {
      console.error('Failed to add question:', error);
      alert(`Failed to add question: ${error.message}`);
      return;
    }
    console.log('Question added successfully:', data);
    setNewQ({ question_text: '', question_type: cfg.types[0], timer_seconds: cfg.defaultTimer, image_url: '', mcq_images: ['', '', '', ''], correct_option: 'A' });
    onRefresh();
  };

  const deleteQuestion = async (id: string) => {
    await supabase.from('questions').delete().eq('id', id);
    onRefresh();
  };

  const handleRoundChange = (v: string) => {
    const rn = Number(v);
    const c = roundConfig[rn];
    setSelectedRound(rn);
    setNewQ({ question_text: '', question_type: c.types[0], timer_seconds: c.defaultTimer, image_url: '', mcq_images: ['', '', '', ''], correct_option: 'A' });
  };

  const isMcq = newQ.question_type === 'image_mcq';
  const optionLabels = ['A', 'B', 'C', 'D'];

  return (
    <div className="space-y-6">
      {/* Round Selector */}
      <div className="flex gap-2 flex-wrap">
        {[1, 2, 3, 4].map(rn => (
          <Button
            key={rn}
            variant={selectedRound === rn ? 'default' : 'outline'}
            onClick={() => handleRoundChange(String(rn))}
            className={`font-mono text-sm ${selectedRound === rn ? 'bg-primary text-primary-foreground' : ''}`}
          >
            {roundConfig[rn].label}
            <span className="ml-2 text-xs opacity-70">
              ({questions.filter(q => q.round_number === rn).length}/{MAX_QUESTIONS})
            </span>
          </Button>
        ))}
      </div>

      {/* Add Question Form */}
      <div className="glass-panel p-6 rounded-xl">
        <h3 className="font-display text-sm uppercase tracking-wider text-primary mb-4">
          Add Question to {cfg.label}
        </h3>
        <p className="font-mono text-xs text-muted-foreground mb-4">
          Question #{nextQNum} of max {MAX_QUESTIONS}
          {nextQNum > MAX_QUESTIONS && <span className="text-destructive ml-2">⚠ Max questions reached</span>}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <Select value={newQ.question_type} onValueChange={v => setNewQ({ ...newQ, question_type: v })}>
            <SelectTrigger className="bg-secondary font-mono"><SelectValue /></SelectTrigger>
            <SelectContent>
              {cfg.types.map(t => (
                <SelectItem key={t} value={t}>
                  {t === 'image_recognition' ? '🖼 Image Recognition' : t === 'text_hint' ? '📝 Text Hint' : t === 'image_mcq' ? '🔲 MCQ (4 Images)' : '🤖 AI Generation'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="number"
            value={newQ.timer_seconds}
            onChange={e => setNewQ({ ...newQ, timer_seconds: Number(e.target.value) })}
            placeholder="Timer (seconds)"
            className="bg-secondary font-mono"
          />
        </div>

        {/* Question text for text_hint or mcq */}
        {(newQ.question_type === 'text_hint' || isMcq) && (
          <Textarea
            value={newQ.question_text}
            onChange={e => setNewQ({ ...newQ, question_text: e.target.value })}
            placeholder={isMcq ? 'Question text (shown to participants)...' : 'Enter text hint that describes the image...'}
            className="bg-secondary font-mono mb-4"
          />
        )}

        {/* MCQ: 4 image uploads + correct answer */}
        {isMcq && (
          <div className="space-y-4 mb-4">
            <p className="font-mono text-xs text-muted-foreground">Upload 4 option images (shown on projector as A, B, C, D)</p>
            <div className="grid grid-cols-2 gap-4">
              {optionLabels.map((label, idx) => (
                <div key={label} className={`border rounded-xl p-3 space-y-2 ${newQ.correct_option === label ? 'border-primary bg-primary/5' : 'border-border'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-bold text-foreground">Option {label}</span>
                    <Button
                      type="button"
                      variant={newQ.correct_option === label ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setNewQ(prev => ({ ...prev, correct_option: label }))}
                      className="font-mono text-xs"
                    >
                      {newQ.correct_option === label ? '✓ Correct' : 'Set Correct'}
                    </Button>
                  </div>
                  {newQ.mcq_images[idx] ? (
                    <img src={newQ.mcq_images[idx]} alt={`Option ${label}`} className="w-full max-h-60 object-contain rounded-lg border border-border bg-secondary" />
                  ) : (
                    <div className="w-full h-40 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground">
                      <Image className="w-10 h-10" />
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Input
                      value={newQ.mcq_images[idx]}
                      onChange={e => {
                        const imgs = [...newQ.mcq_images];
                        imgs[idx] = e.target.value;
                        setNewQ(prev => ({ ...prev, mcq_images: imgs }));
                      }}
                      placeholder="Image URL"
                      className="bg-secondary font-mono text-xs flex-1"
                    />
                    <label className="cursor-pointer shrink-0">
                      <span className="bg-secondary px-3 py-2 rounded font-mono text-xs border border-border hover:border-primary transition-colors inline-flex items-center gap-1">
                        <Image className="w-3 h-3" /> Upload
                      </span>
                      <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && handleImageUpload(e.target.files[0], idx)} />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Standard image upload (non-MCQ) */}
        {!isMcq && (
          <div className="space-y-3 mb-4">
            <p className="font-mono text-xs text-muted-foreground">
              {newQ.question_type === 'text_hint'
                ? 'Reference image (shown on projector for admin reference)'
                : 'Image to display on projector screen'}
            </p>
            <div className="flex gap-3 items-center">
              <Input
                value={newQ.image_url}
                onChange={e => setNewQ({ ...newQ, image_url: e.target.value })}
                placeholder="Image URL (or upload below)"
                className="bg-secondary font-mono flex-1"
              />
              <label className="cursor-pointer shrink-0">
                <span className="bg-secondary px-4 py-2 rounded font-mono text-xs border border-border hover:border-primary transition-colors inline-flex items-center gap-1">
                  <Image className="w-4 h-4" /> Upload
                </span>
                <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && handleImageUpload(e.target.files[0], 'main')} />
              </label>
            </div>
            {newQ.image_url && (
              <img src={newQ.image_url} alt="Preview" className="w-32 h-32 object-cover rounded-lg border border-border" />
            )}
          </div>
        )}

        <Button
          onClick={addQuestion}
          disabled={nextQNum > MAX_QUESTIONS || (isMcq && newQ.mcq_images.some(u => !u))}
          className="bg-primary text-primary-foreground font-mono"
        >
          <Plus className="w-4 h-4 mr-1" /> Add Question #{nextQNum}
        </Button>
      </div>

      {/* Existing Questions List */}
      <div className="glass-panel overflow-hidden rounded-xl">
        <div className="p-4 border-b border-border">
          <h3 className="font-display text-sm uppercase tracking-wider text-primary">
            {cfg.label} — {roundQuestions.length} Questions
          </h3>
        </div>
        {roundQuestions.length > 0 ? (
          <div className="divide-y divide-border/30">
            {roundQuestions.map(q => (
              <div key={q.id} className="flex items-center gap-4 p-4">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <span className="font-mono text-sm text-primary font-bold">Q{q.question_number}</span>
                </div>
                {q.question_type === 'image_mcq' && q.options ? (
                  <div className="flex gap-1 shrink-0">
                    {['A', 'B', 'C', 'D'].map(label => (
                      <img
                        key={label}
                        src={(q.options as any)[label]}
                        className={`w-10 h-10 object-cover rounded border ${q.correct_answer === label ? 'border-primary border-2' : 'border-border'}`}
                        alt={label}
                      />
                    ))}
                  </div>
                ) : q.image_url ? (
                  <img src={q.image_url} className="w-16 h-16 object-cover rounded-lg border border-border shrink-0" />
                ) : (
                  <div className="w-16 h-16 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                    <FileText className="w-6 h-6 text-muted-foreground" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`font-mono text-xs px-2 py-0.5 rounded ${
                      q.question_type === 'image_recognition' ? 'bg-primary/20 text-primary' :
                      q.question_type === 'text_hint' ? 'bg-accent/20 text-accent' :
                      q.question_type === 'image_mcq' ? 'bg-secondary text-foreground border border-border' :
                      'bg-secondary text-foreground'
                    }`}>
                      {q.question_type === 'image_recognition' ? '🖼 Image' : q.question_type === 'text_hint' ? '📝 Text' : q.question_type === 'image_mcq' ? '🔲 MCQ' : '🤖 AI'}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">{q.timer_seconds}s</span>
                    {q.question_type === 'image_mcq' && q.correct_answer && (
                      <span className="font-mono text-xs text-primary">Answer: {q.correct_answer}</span>
                    )}
                  </div>
                  {q.question_text && (
                    <p className="font-mono text-sm text-foreground truncate">{q.question_text}</p>
                  )}
                </div>
                <Button variant="ghost" size="sm" onClick={() => deleteQuestion(q.id)} className="text-destructive shrink-0">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center">
            <p className="font-mono text-sm text-muted-foreground">No questions added yet for this round.</p>
          </div>
        )}
      </div>
    </div>
  );
}
