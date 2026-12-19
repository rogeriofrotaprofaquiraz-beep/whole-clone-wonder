import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Trash2, ArrowUp, ArrowDown, Copy, Layers, Image as ImageIcon, Sparkles, LayoutTemplate, Type, Mic, Video, Table, Palette, ChevronLeft } from 'lucide-react';
import SlideCanvas, { type CanvasSlide } from '@/components/aula/SlideCanvas';

interface TopicSlideEditorProps {
  isOpen: boolean;
  onClose: () => void;
  topicTitle: string;
  initialSlides?: CanvasSlide[];
  onSave: (slides: CanvasSlide[]) => void;
}

export const TopicSlideEditor: React.FC<TopicSlideEditorProps> = ({
  isOpen,
  onClose,
  topicTitle,
  initialSlides = [{ title: 'Insira o título aqui...', emoji: '💡', lines: ['Adicione conteúdo ou texto...'] }],
  onSave
}) => {
  const [slides, setSlides] = useState<CanvasSlide[]>(initialSlides.length ? initialSlides : [{ title: 'Insira o título aqui...', emoji: '💡', lines: ['Adicione conteúdo ou texto...'] }]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedObj, setSelectedObj] = useState<string | null>(null);
  const [presentationTitle, setPresentationTitle] = useState<string>(topicTitle || 'Apresentação sem título');

  const currentSlide = slides[currentIndex] || slides[0];

  React.useEffect(() => {
    if (currentIndex >= slides.length) {
      setCurrentIndex(Math.max(0, slides.length - 1));
    }
  }, [slides.length, currentIndex]);

  const updateCurrentSlide = (partial: Partial<CanvasSlide>) => {
    setSlides(slides.map((s, idx) => idx === currentIndex ? { ...s, ...partial } : s));
  };

  const addSlide = () => {
    const newSl: CanvasSlide = { title: `Novo Slide ${slides.length + 1}`, emoji: '📌', lines: ['Texto do slide...'] };
    setSlides([...slides, newSl]);
    setCurrentIndex(slides.length);
  };

  const duplicateSlide = () => {
    const dup = { ...currentSlide, title: `${currentSlide.title} (Cópia)` };
    const next = [...slides];
    next.splice(currentIndex + 1, 0, dup);
    setSlides(next);
    setCurrentIndex(currentIndex + 1);
  };

  const removeSlide = () => {
    if (slides.length <= 1) {
      toast.error('A apresentação precisa ter pelo menos um slide.');
      return;
    }
    const next = slides.filter((_, idx) => idx !== currentIndex);
    setSlides(next);
    setCurrentIndex(Math.max(0, currentIndex - 1));
  };

  const moveSlide = (dir: -1 | 1) => {
    const target = currentIndex + dir;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    const temp = next[currentIndex];
    next[currentIndex] = next[target];
    next[target] = temp;
    setSlides(next);
    setCurrentIndex(target);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[100vw] w-screen h-screen max-h-screen flex flex-col p-0 overflow-hidden bg-white text-slate-900 border-0 rounded-none">
        
        {/* Barra superior exata Wayground style */}
        <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full h-9 w-9 border border-slate-200 hover:bg-slate-100">
              <ChevronLeft size={20} className="text-slate-700" />
            </Button>
            <Input 
              value={presentationTitle} 
              onChange={e => setPresentationTitle(e.target.value)}
              className="max-w-xs h-9 font-medium text-slate-800 border-slate-200 bg-white shadow-none focus-visible:ring-1 focus-visible:ring-violet-500"
            />
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xs font-medium text-slate-500 font-mono">{currentIndex + 1}/{slides.length}</span>
            <Button className="bg-violet-600 hover:bg-violet-700 text-white font-bold px-6 h-9 shadow-sm" onClick={() => { onSave(slides); toast.success('Apresentação salva com sucesso!'); onClose(); }}>Salvar</Button>
          </div>
        </div>

        {/* Barra de Ferramentas Estilo Wayground (Texto, Imagem, Áudio, Vídeo, Tabela, Temas) */}
        <div className="bg-slate-50/80 border-b border-slate-200 px-6 py-2 flex items-center gap-6 overflow-x-auto shrink-0 text-sm">
          <button type="button" onClick={() => updateCurrentSlide({ title: currentSlide.title || 'Novo Título' })} className="flex items-center gap-1.5 text-slate-700 hover:text-violet-700 font-medium py-1 px-2 rounded hover:bg-white transition">
            <Type size={16} className="text-violet-600" /> Texto
          </button>
          <label className="flex items-center gap-1.5 text-slate-700 hover:text-violet-700 font-medium py-1 px-2 rounded hover:bg-white transition cursor-pointer">
            <ImageIcon size={16} className="text-violet-600" /> Imagem
            <input type="file" accept="image/*" className="hidden" onChange={e => {
              const f = e.target.files?.[0];
              if (!f) return;
              const url = URL.createObjectURL(f);
              updateCurrentSlide({ image: url });
              toast.success('Imagem adicionada!');
            }} />
          </label>
          <button type="button" onClick={() => toast.info('Ferramenta de áudio / gravação ativada')} className="flex items-center gap-1.5 text-slate-700 hover:text-violet-700 font-medium py-1 px-2 rounded hover:bg-white transition">
            <Mic size={16} className="text-violet-600" /> Áudio
          </button>
          <button type="button" onClick={() => {
            const url = prompt('Cole a URL do vídeo do YouTube:');
            if (url) updateCurrentSlide({ videoUrl: url });
          }} className="flex items-center gap-1.5 text-slate-700 hover:text-violet-700 font-medium py-1 px-2 rounded hover:bg-white transition">
            <Video size={16} className="text-violet-600" /> Vídeo
          </button>
          <div className="h-4 w-px bg-slate-300" />
          <button type="button" onClick={() => toast.info('Tabelas')} className="flex items-center gap-1.5 text-slate-700 hover:text-violet-700 font-medium py-1 px-2 rounded hover:bg-white transition">
            <Table size={16} className="text-violet-600" /> Tabela
          </button>
          <button type="button" onClick={() => toast.info('Formas')} className="flex items-center gap-1.5 text-slate-700 hover:text-violet-700 font-medium py-1 px-2 rounded hover:bg-white transition">
            <LayoutTemplate size={16} className="text-violet-600" /> Formas
          </button>
          <button type="button" onClick={() => toast.info('Fórmula matemática')} className="flex items-center gap-1.5 text-slate-700 hover:text-violet-700 font-medium py-1 px-2 rounded hover:bg-white transition">
            <span className="font-serif italic font-bold text-violet-600">f(x)</span> Fórmulas
          </button>
          <div className="h-4 w-px bg-slate-300" />
          <button type="button" onClick={() => toast.info('Temas de cores disponíveis')} className="flex items-center gap-1.5 text-slate-700 hover:text-violet-700 font-medium py-1 px-2 rounded hover:bg-white transition">
            <Palette size={16} className="text-violet-600" /> Temas
          </button>
        </div>

        <div className="flex flex-1 min-h-0 bg-slate-100 overflow-hidden">
          {/* Coluna Esquerda: Miniaturas dos Slides */}
          <div className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0">
            <div className="p-3 border-b border-slate-100">
              <Button onClick={addSlide} variant="outline" className="w-full border-violet-200 text-violet-700 bg-violet-50/50 hover:bg-violet-100 hover:text-violet-800 font-semibold gap-2 shadow-none">
                <Plus size={16} /> Adicionar
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
              {slides.map((s, idx) => (
                <div key={idx} onClick={() => { setCurrentIndex(idx); setSelectedObj(null); }}
                  className={`group relative rounded-lg border cursor-pointer transition-all p-2 bg-white shadow-sm hover:border-violet-400 ${currentIndex === idx ? 'border-2 border-violet-600 ring-2 ring-violet-500/10' : 'border-slate-200'}`}>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-1">
                    <span>{idx + 1}</span>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 bg-white shadow rounded border border-slate-200 px-1" onClick={e => e.stopPropagation()}>
                      <button type="button" disabled={idx === 0} onClick={() => moveSlide(-1)} className="p-0.5 hover:bg-slate-100 text-slate-600 rounded disabled:opacity-30"><ArrowUp size={10} /></button>
                      <button type="button" disabled={idx === slides.length - 1} onClick={() => moveSlide(1)} className="p-0.5 hover:bg-slate-100 text-slate-600 rounded disabled:opacity-30"><ArrowDown size={10} /></button>
                      <button type="button" onClick={removeSlide} className="p-0.5 hover:bg-red-50 text-red-600 rounded"><Trash2 size={10} /></button>
                    </div>
                  </div>
                  <div className="pointer-events-none transform scale-[0.38] origin-top-left w-[260%] -mb-[52%] rounded overflow-hidden border border-slate-200 bg-white">
                    <SlideCanvas slide={s} />
                  </div>
                  <div className="text-[11px] text-slate-700 truncate mt-1 font-medium">
                    {s.title || 'Slide sem título'}
                  </div>
                </div>
              ))}

              <div className="pt-2">
                <Button onClick={addSlide} variant="ghost" className="w-full text-xs text-slate-500 hover:text-slate-800 border border-dashed border-slate-300">
                  + Adicionar
                </Button>
              </div>
            </div>
          </div>

          {/* Área Central: Palco do Slide em destaque e Notas abaixo */}
          <div className="flex-1 flex flex-col min-h-0 p-6 overflow-y-auto bg-slate-100">
            <div className="max-w-4xl w-full mx-auto flex flex-col gap-4 flex-1">
              
              {/* Canvas em tamanho grande */}
              <div className="bg-white rounded-xl shadow-lg p-8 border border-slate-200 flex flex-col justify-center min-h-[480px]">
                <div className="mb-4">
                  <Input 
                    className="font-extrabold text-2xl border-0 border-b border-transparent hover:border-slate-200 focus:border-violet-500 rounded-none px-0 shadow-none text-slate-900 bg-transparent"
                    value={currentSlide.title}
                    onChange={e => updateCurrentSlide({ title: e.target.value })}
                    placeholder="Insira o título aqui..."
                  />
                </div>

                <SlideCanvas slide={currentSlide} editable={true} onChange={updateCurrentSlide} selected={selectedObj} onSelect={setSelectedObj} />
              </div>

              {/* Notas do slide (idêntico ao wayground) */}
              <div className="bg-white rounded-xl shadow-sm p-4 border border-slate-200">
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
                  Notas do slide
                </label>
                <Textarea 
                  placeholder="Adicione notas do apresentador para este slide (opcional). Somente você poderá vê-las."
                  value={currentSlide.imageCaption || ''}
                  onChange={e => updateCurrentSlide({ imageCaption: e.target.value })}
                  className="text-sm border-slate-200 resize-none bg-white text-slate-800 focus-visible:ring-violet-500"
                  rows={3}
                />
              </div>

            </div>
          </div>

        </div>
      </DialogContent>
    </Dialog>
  );
};
