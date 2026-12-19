import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Trash2, ArrowUp, ArrowDown, Copy, Layers, Image as ImageIcon, Sparkles } from 'lucide-react';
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
  initialSlides = [{ title: 'Novo Slide', emoji: '💡', lines: ['Digite o conteúdo aqui...'] }],
  onSave
}) => {
  const [slides, setSlides] = useState<CanvasSlide[]>(initialSlides.length ? initialSlides : [{ title: 'Novo Slide', emoji: '💡', lines: ['Digite o conteúdo aqui...'] }]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedObj, setSelectedObj] = useState<string | null>(null);

  const currentSlide = slides[currentIndex] || slides[0];

  // Garante que o índice atual é válido ao reabrir ou alterar slides
  React.useEffect(() => {
    if (currentIndex >= slides.length) {
      setCurrentIndex(Math.max(0, slides.length - 1));
    }
  }, [slides.length, currentIndex]);

  const updateCurrentSlide = (partial: Partial<CanvasSlide>) => {
    setSlides(slides.map((s, idx) => idx === currentIndex ? { ...s, ...partial } : s));
  };

  const addSlide = () => {
    const newSl: CanvasSlide = { title: `Slide ${slides.length + 1}`, emoji: '📌', lines: ['Novo conteúdo...'] };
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
      <DialogContent className="max-w-[98vw] w-[1500px] h-[92vh] max-h-[96vh] flex flex-col p-0 overflow-hidden bg-slate-100">
        <DialogHeader className="px-6 py-3 bg-white border-b flex flex-row items-center justify-between shrink-0 shadow-sm">
          <DialogTitle className="text-lg font-black text-slate-800 flex items-center gap-2">
            <Layers className="w-5 h-5 text-violet-600" />
            Editor de Apresentação (PowerPoint) · <span className="text-violet-600 font-semibold">{topicTitle}</span>
          </DialogTitle>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={onClose}>Cancelar</Button>
            <Button className="bg-violet-700 hover:bg-violet-800 text-white font-bold px-5" onClick={() => { onSave(slides); toast.success('Apresentação salva com sucesso!'); onClose(); }}>Salvar Apresentação</Button>
          </div>
        </DialogHeader>

        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Sidebar esquerda com miniaturas estilo PowerPoint */}
          <div className="w-80 bg-white border-r flex flex-col shrink-0">
            <div className="p-3.5 border-b flex items-center justify-between bg-slate-50">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Layers size={14} className="text-violet-600" /> Slides ({slides.length})
              </span>
              <Button size="sm" className="h-7 bg-violet-700 hover:bg-violet-800 text-white text-xs gap-1 font-bold shadow-sm" onClick={addSlide}>
                <Plus size={14} /> Novo Slide
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50/50">
              {slides.map((s, idx) => (
                <div key={idx} onClick={() => { setCurrentIndex(idx); setSelectedObj(null); }}
                  className={`group relative rounded-xl border-2 cursor-pointer transition-all p-2.5 bg-white shadow-sm hover:shadow ${currentIndex === idx ? 'border-violet-600 ring-2 ring-violet-200 bg-violet-50/10' : 'border-slate-200 hover:border-slate-300'}`}>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-600 mb-1.5">
                    <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-mono">#{idx + 1}</span>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-white/90 px-1 rounded shadow-sm border" onClick={e => e.stopPropagation()}>
                      <button type="button" title="Mover para cima" disabled={idx === 0} onClick={() => moveSlide(-1)} className="p-1 hover:bg-slate-100 rounded disabled:opacity-30"><ArrowUp size={12} /></button>
                      <button type="button" title="Mover para baixo" disabled={idx === slides.length - 1} onClick={() => moveSlide(1)} className="p-1 hover:bg-slate-100 rounded disabled:opacity-30"><ArrowDown size={12} /></button>
                      <button type="button" title="Excluir" onClick={removeSlide} className="p-1 hover:bg-red-50 text-red-600 rounded"><Trash2 size={12} /></button>
                    </div>
                  </div>
                  <div className="pointer-events-none transform scale-[0.42] origin-top-left w-[238%] -mb-[46%] rounded-lg overflow-hidden border shadow-sm bg-white">
                    <SlideCanvas slide={s} />
                  </div>
                  <div className="text-xs font-bold text-slate-800 truncate mt-1 flex items-center gap-1">
                    <span>{s.emoji}</span>
                    <span className="truncate">{s.title || 'Slide sem título'}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3 border-t bg-slate-50 flex items-center justify-between">
              <Button variant="outline" size="sm" className="text-xs gap-1" onClick={duplicateSlide}><Copy size={12} /> Duplicar</Button>
              <Button variant="outline" size="sm" className="text-xs text-red-600 hover:bg-red-50 hover:text-red-700 gap-1" onClick={removeSlide}><Trash2 size={12} /> Excluir</Button>
            </div>
          </div>

          {/* Área principal estilo PowerPoint em tamanho real */}
          <div className="flex-1 flex flex-col min-h-0 p-6 overflow-y-auto bg-slate-100">
            <div className="max-w-5xl w-full mx-auto space-y-4">
              <div className="bg-white rounded-2xl shadow-xl p-6 border flex flex-col gap-4">
                <div className="flex items-center justify-between pb-3 border-b">
                  <div className="flex items-center gap-3">
                    <div className="bg-violet-100 text-violet-700 font-black px-3 py-1 rounded-lg text-sm">
                      Slide {currentIndex + 1} de {slides.length}
                    </div>
                    <Input 
                      className="font-bold text-base max-w-sm h-9 border-slate-300 focus-visible:ring-violet-500"
                      value={currentSlide.title}
                      onChange={e => updateCurrentSlide({ title: e.target.value })}
                      placeholder="Título principal do slide..."
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" disabled={currentIndex === 0} onClick={() => setCurrentIndex(currentIndex - 1)}>Anterior</Button>
                    <Button variant="outline" size="sm" disabled={currentIndex === slides.length - 1} onClick={() => setCurrentIndex(currentIndex + 1)}>Próximo</Button>
                  </div>
                </div>

                <SlideCanvas slide={currentSlide} editable={true} onChange={updateCurrentSlide} selected={selectedObj} onSelect={setSelectedObj} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider flex items-center gap-1">
                      <ImageIcon size={14} className="text-violet-600" /> Imagem Ilustrativa (URL ou Upload)
                    </label>
                    <div className="flex gap-2">
                      <Input 
                        placeholder="https://exemplo.com/imagem.png" 
                        value={currentSlide.image || ''} 
                        onChange={e => updateCurrentSlide({ image: e.target.value || undefined })} 
                        className="text-sm"
                      />
                      <label className="cursor-pointer bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1 shrink-0">
                        Enviar
                        <input type="file" accept="image/*" className="hidden" onChange={async e => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = URL.createObjectURL(f);
                          updateCurrentSlide({ image: url });
                          toast.success('Imagem carregada com sucesso!');
                        }} />
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider flex items-center gap-1">
                      <Sparkles size={14} className="text-violet-600" /> Notas do Apresentador
                    </label>
                    <Input 
                      placeholder="Notas ou explicação oral para este slide..."
                      value={currentSlide.imageCaption || ''}
                      onChange={e => updateCurrentSlide({ imageCaption: e.target.value })}
                      className="text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
