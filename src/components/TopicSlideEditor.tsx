import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Trash2, ArrowUp, ArrowDown, Copy, Layers } from 'lucide-react';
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
      <DialogContent className="max-w-[95vw] w-[1400px] h-[90vh] max-h-[95vh] flex flex-col p-0 overflow-hidden bg-slate-100">
        <DialogHeader className="px-6 py-3 bg-white border-b flex flex-row items-center justify-between shrink-0">
          <DialogTitle className="text-lg font-black text-slate-800 flex items-center gap-2">
            <Layers className="w-5 h-5 text-violet-600" />
            Editor de Slides (PowerPoint) · <span className="text-violet-600 font-semibold">{topicTitle}</span>
          </DialogTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>Cancelar</Button>
            <Button className="bg-violet-700 hover:bg-violet-800 text-white" onClick={() => { onSave(slides); toast.success('Slides salvos com sucesso!'); onClose(); }}>Salvar Apresentação</Button>
          </div>
        </DialogHeader>

        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Sidebar esquerda com miniaturas estilo PowerPoint */}
          <div className="w-72 bg-white border-r flex flex-col shrink-0">
            <div className="p-3 border-b flex items-center justify-between bg-slate-50">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Slides ({slides.length})</span>
              <Button size="sm" className="h-7 bg-violet-700 hover:bg-violet-800 text-white text-xs gap-1" onClick={addSlide}>
                <Plus size={14} /> Adicionar
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {slides.map((s, idx) => (
                <div key={idx} onClick={() => { setCurrentIndex(idx); setSelectedObj(null); }}
                  className={`group relative rounded-xl border-2 cursor-pointer transition-all p-2 bg-white shadow-sm ${currentIndex === idx ? 'border-violet-600 ring-2 ring-violet-200' : 'border-slate-200 hover:border-slate-300'}`}>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-600 mb-1">
                    <span>{idx + 1}</span>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1" onClick={e => e.stopPropagation()}>
                      <button type="button" title="Mover para cima" disabled={idx === 0} onClick={() => moveSlide(-1)} className="p-0.5 hover:bg-slate-100 rounded disabled:opacity-30"><ArrowUp size={12} /></button>
                      <button type="button" title="Mover para baixo" disabled={idx === slides.length - 1} onClick={() => moveSlide(1)} className="p-0.5 hover:bg-slate-100 rounded disabled:opacity-30"><ArrowDown size={12} /></button>
                      <button type="button" title="Excluir" onClick={removeSlide} className="p-0.5 hover:bg-red-50 text-red-600 rounded"><Trash2 size={12} /></button>
                    </div>
                  </div>
                  <div className="pointer-events-none transform scale-[0.4] origin-top-left w-[220%] -mb-[45%] rounded overflow-hidden border bg-white">
                    <SlideCanvas slide={s} />
                  </div>
                  <div className="text-xs font-semibold text-slate-800 truncate mt-1">{s.title || 'Slide sem título'}</div>
                </div>
              ))}
            </div>

            <div className="p-3 border-t bg-slate-50 flex items-center justify-between">
              <Button variant="outline" size="sm" className="text-xs" onClick={duplicateSlide}><Copy size={12} className="mr-1" /> Duplicar</Button>
              <Button variant="outline" size="sm" className="text-xs text-red-600 hover:bg-red-50" onClick={removeSlide}><Trash2 size={12} className="mr-1" /> Excluir</Button>
            </div>
          </div>

          {/* Área principal em tamanho real similar ao PowerPoint / Wayground */}
          <div className="flex-1 flex flex-col min-h-0 p-6 overflow-y-auto bg-slate-100">
            <div className="max-w-4xl w-full mx-auto space-y-4">
              <div className="bg-white rounded-2xl shadow-xl p-6 border">
                <div className="flex items-center justify-between mb-4 pb-3 border-b">
                  <div>
                    <span className="text-xs font-bold text-violet-700 uppercase tracking-wider">Slide {currentIndex + 1} de {slides.length}</span>
                    <h3 className="text-lg font-black text-slate-900">Edição em Tamanho Real</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" disabled={currentIndex === 0} onClick={() => setCurrentIndex(currentIndex - 1)}>Anterior</Button>
                    <Button variant="outline" size="sm" disabled={currentIndex === slides.length - 1} onClick={() => setCurrentIndex(currentIndex + 1)}>Próximo</Button>
                  </div>
                </div>

                <SlideCanvas slide={currentSlide} editable={true} onChange={updateCurrentSlide} selected={selectedObj} onSelect={setSelectedObj} />
              </div>

              <div className="bg-white rounded-2xl shadow p-4 border">
                <label className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">Notas do Orador / Explicação</label>
                <Textarea className="w-full bg-slate-50 border" rows={3} placeholder="Adicione notas do apresentador para este slide (opcional)..." value={currentSlide.imageCaption || ''} onChange={e => updateCurrentSlide({ imageCaption: e.target.value })} />
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
