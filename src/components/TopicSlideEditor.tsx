import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Image, Table, Shapes, Video, Mic, FileText, Sparkles, Plus, Trash2, Check, X, Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight, Link, Smile, Layers } from 'lucide-react';

interface SlideItem {
  id: string;
  title: string;
  content: string;
}

interface TopicSlideEditorProps {
  isOpen: boolean;
  onClose: () => void;
  topicTitle: string;
  initialSlides?: SlideItem[];
  onSave: (slides: SlideItem[]) => void;
}

export const TopicSlideEditor: React.FC<TopicSlideEditorProps> = ({
  isOpen,
  onClose,
  topicTitle,
  initialSlides = [{ id: '1', title: 'Introdução', content: 'Digite o conteúdo detalhado, notas do orador, explicação ou bullet points...' }],
  onSave
}) => {
  const [slides, setSlides] = useState<SlideItem[]>(initialSlides);
  const [activeSlideId, setActiveSlideId] = useState<string>(slides[0]?.id || '1');

  const activeSlide = slides.find(s => s.id === activeSlideId) || slides[0];

  const handleContentChange = (val: string) => {
    setSlides(slides.map(s => s.id === activeSlideId ? { ...s, content: val } : s));
  };

  const handleTitleChange = (title: string) => {
    setSlides(slides.map(s => s.id === activeSlideId ? { ...s, title } : s));
  };

  const addSlide = () => {
    const newId = String(Date.now());
    const newSlide = { id: newId, title: `Slide ${slides.length + 1}`, content: 'Novo conteúdo de slide...' };
    setSlides([...slides, newSlide]);
    setActiveSlideId(newId);
    toast.success('Novo slide adicionado!');
  };

  const removeSlide = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (slides.length <= 1) {
      toast.error('O tópico precisa ter pelo menos 1 slide.');
      return;
    }
    const next = slides.filter(s => s.id !== id);
    setSlides(next);
    if (activeSlideId === id) {
      setActiveSlideId(next[0].id);
    }
    toast.success('Slide removido.');
  };

  const insertMarkdown = (snippet: string) => {
    handleContentChange((activeSlide?.content || '') + '\n' + snippet);
    toast.success('Elemento inserido no slide!');
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    insertMarkdown(`![${file.name}](${url})`);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl h-[90vh] bg-slate-950 text-white border border-white/20 flex flex-col p-6">
        <DialogHeader className="flex flex-row items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
              <Layers className="w-5 h-5 text-white" />
            </div>
            <div>
              <DialogTitle className="text-xl font-black tracking-tight">
                Editor Interativo PowerPoint & Wayground
              </DialogTitle>
              <p className="text-xs text-slate-400">Crie slides dinâmicos, textos interativos e mídias para: <strong className="text-blue-400">{topicTitle}</strong></p>
            </div>
          </div>
        </DialogHeader>

        {/* PowerPoint Ribbon Menu Bar */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-900/80 border border-white/10 p-2 rounded-xl text-xs overflow-x-auto">
          <div className="flex items-center gap-1 border-r border-white/10 pr-2">
            <label className="cursor-pointer flex items-center gap-1 bg-blue-600/20 hover:bg-blue-600/40 text-blue-300 px-2.5 py-1.5 rounded-lg border border-blue-500/30 transition">
              <Image className="w-4 h-4" />
              <span>Inserir Imagem</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
            </label>
            <Button variant="ghost" size="sm" onClick={() => insertMarkdown('| Coluna 1 | Coluna 2 |\n| --- | --- |\n| Dado A | Dado B |')} className="text-slate-300 hover:text-white hover:bg-white/10 h-8">
              <Table className="w-4 h-4 mr-1 text-emerald-400" /> Tabela
            </Button>
            <Button variant="ghost" size="sm" onClick={() => insertMarkdown('--- [FORMA: Retângulo de Destaque] ---')} className="text-slate-300 hover:text-white hover:bg-white/10 h-8">
              <Shapes className="w-4 h-4 mr-1 text-amber-400" /> Formas
            </Button>
          </div>

          <div className="flex items-center gap-1 border-r border-white/10 pr-2">
            <Button variant="ghost" size="sm" onClick={() => insertMarkdown('**Texto em Negrito**')} className="text-slate-300 hover:text-white hover:bg-white/10 h-8 px-2">
              <Bold className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => insertMarkdown('*Texto em Itálico*')} className="text-slate-300 hover:text-white hover:bg-white/10 h-8 px-2">
              <Italic className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => insertMarkdown('<u>Sublinhado</u>')} className="text-slate-300 hover:text-white hover:bg-white/10 h-8 px-2">
              <Underline className="w-3.5 h-3.5" />
            </Button>
          </div>

          <div className="flex items-center gap-1 border-r border-white/10 pr-2">
            <Button variant="ghost" size="sm" onClick={() => insertMarkdown('\n> 💡 **Dica Wayground**: Insira aqui o destaque científico ou curiosidade atômica.\n')} className="text-slate-300 hover:text-white hover:bg-white/10 h-8">
              <Sparkles className="w-3.5 h-3.5 mr-1 text-yellow-400" /> Inserir Destaque
            </Button>
            <Button variant="ghost" size="sm" onClick={() => insertMarkdown('\n### Exercício Prático\n- Questão 1: ...\n')} className="text-slate-300 hover:text-white hover:bg-white/10 h-8">
              <FileText className="w-3.5 h-3.5 mr-1 text-emerald-400" /> Inserir Prática
            </Button>
            <Button variant="ghost" size="sm" onClick={() => insertMarkdown('\n❓ **Quiz Rápido**: Qual a resposta correta?\n- [ ] A\n- [X] B\n')} className="text-slate-300 hover:text-white hover:bg-white/10 h-8">
              <Smile className="w-3.5 h-3.5 mr-1 text-fuchsia-400" /> Inserir Quiz
            </Button>
          </div>

          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => insertMarkdown('[Vídeo Explicativo](https://youtube.com)')} className="text-slate-300 hover:text-white hover:bg-white/10 h-8">
              <Video className="w-3.5 h-3.5 mr-1 text-red-400" /> Vídeo
            </Button>
            <Button variant="ghost" size="sm" onClick={() => insertMarkdown('[Áudio Explicativo](https://audio.mp3)')} className="text-slate-300 hover:text-white hover:bg-white/10 h-8">
              <Mic className="w-3.5 h-3.5 mr-1 text-blue-400" /> Áudio
            </Button>
          </div>
        </div>

        {/* Main Editor Body */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 flex-1 overflow-hidden mt-4">
          {/* Left Column: Slides List */}
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 flex flex-col gap-3 overflow-y-auto">
            <div className="text-xs font-black uppercase text-slate-400 tracking-wider mb-1">
              Slides do Conteúdo
            </div>
            {slides.map((s, idx) => (
              <div
                key={s.id}
                onClick={() => setActiveSlideId(s.id)}
                className={`group relative flex items-center justify-between p-3 rounded-xl cursor-pointer border transition-all ${
                  activeSlideId === s.id
                    ? 'bg-blue-600/20 border-blue-500 text-white shadow-lg shadow-blue-500/20'
                    : 'bg-slate-800/40 border-white/5 text-slate-300 hover:bg-slate-800 hover:border-white/20'
                }`}
              >
                <div className="flex flex-col truncate">
                  <span className="text-xs font-bold">Slide {idx + 1}: {s.title}</span>
                </div>
                <div className="flex items-center gap-1">
                  {activeSlideId === s.id && <span className="text-[10px] bg-blue-600 px-1.5 py-0.5 rounded text-white font-bold">Ativo</span>}
                  <button onClick={(e) => removeSlide(s.id, e)} className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}

            <Button onClick={addSlide} variant="outline" className="mt-2 border-dashed border-white/20 hover:border-blue-500 hover:bg-blue-500/10 text-xs">
              <Plus className="w-4 h-4 mr-1" /> Adicionar Slide
            </Button>
          </div>

          {/* Right Column: Slide Content Editor */}
          <div className="md:col-span-3 bg-slate-900/60 border border-white/10 rounded-2xl p-6 flex flex-col gap-4 overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="w-full max-w-md">
                <label className="text-[10px] uppercase font-bold text-slate-400 mb-1 block">Título do Slide</label>
                <Input
                  value={activeSlide?.title || ''}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="bg-slate-950 border-white/20 text-white"
                />
              </div>
            </div>

            <div className="flex-1 flex flex-col">
              <label className="text-[10px] uppercase font-bold text-slate-400 mb-1 block">Conteúdo do Slide (Markdown / Editor Wayground)</label>
              <Textarea
                value={activeSlide?.content || ''}
                onChange={(e) => handleContentChange(e.target.value)}
                placeholder="Digite o conteúdo detalhado, notas do orador, explicações ou bullet points..."
                className="flex-1 bg-slate-950 border-white/20 text-white font-mono text-sm p-4 min-h-[300px] resize-none"
              />
            </div>

            <div className="bg-blue-950/30 border border-blue-500/20 rounded-xl p-3 flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-blue-400 shrink-0" />
              <p className="text-xs text-blue-200/80">
                <strong>Dica Wayground:</strong> Use formatação rica com tópicos e destaque de termos para maior engajamento dos alunos.
              </p>
            </div>
          </div>
        </div>

        <DialogFooter className="flex items-center justify-between pt-4 border-t border-white/10 mt-4">
          <span className="text-xs text-slate-500">Sincronizado automaticamente com o banco de dados</span>
          <div className="flex gap-3">
            <Button variant="ghost" onClick={onClose} className="text-slate-400 hover:text-white">
              Cancelar
            </Button>
            <Button onClick={() => { onSave(slides); onClose(); toast.success('Slides salvos com sucesso!'); }} className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold shadow-lg shadow-blue-500/30">
              Salvar Conteúdo do Slide
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
