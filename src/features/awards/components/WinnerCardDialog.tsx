import { useEffect, useRef, useState } from 'react';
import { useToast } from '../../../context/ToastContext';
import { useDialogFocus } from '../../../hooks/useDialogFocus';
import type { Finalist } from '../model/types';
import { drawWinnerCard, winnerCaption, type CardStyle } from '../model/winnerCard';

const STYLES: Array<{ id: CardStyle; label: string }> = [{ id: 'colour', label: 'Colour' }, { id: 'gold', label: 'Black & gold' }];
interface Card { file: File; url: string }

/** Shows the winner's story card in two styles, ready to post. A tied award has everyone on the same card. */
export default function WinnerCardDialog({ section, title, winners, onClose }: { section: string; title: string; winners: Finalist[]; onClose: () => void }) {
  const { toast } = useToast();
  const panelRef = useDialogFocus(onClose);
  const [style, setStyle] = useState<CardStyle>('colour');
  const [cards, setCards] = useState<Partial<Record<CardStyle, Card>>>({});
  const [failed, setFailed] = useState(false);
  const urls = useRef<string[]>([]);
  const caption = winnerCaption(title, winners);
  const card = cards[style];
  const canShare = !!card && !!navigator.canShare?.({ files: [card.file] });

  // Both are made up front: switching is instant, and phones only open the share sheet straight after a tap.
  useEffect(() => {
    let closed = false;
    void (async () => {
      for (const { id } of STYLES) {
        const file = await drawWinnerCard(id, section, title, winners);
        if (closed) return;
        const url = URL.createObjectURL(file);
        urls.current.push(url);
        setCards((made) => ({ ...made, [id]: { file, url } }));
      }
    })().catch(() => { if (!closed) setFailed(true); });
    return () => { closed = true; urls.current.forEach((url) => URL.revokeObjectURL(url)); urls.current = []; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function share() {
    try {
      await navigator.share({ files: [card!.file], text: caption });
    } catch (error) {
      if ((error as Error).name !== 'AbortError') toast("Sharing didn't open. Save the picture and post it instead.", 'error');
    }
  }

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(caption);
      toast('Caption copied.', 'success');
    } catch {
      toast('The caption could not be copied on this device.', 'error');
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/95" role="dialog" aria-modal="true" aria-label={`Winner card: ${title}`}>
      <div ref={panelRef} className="relative h-full max-w-md mx-auto px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col">
        <div className="flex items-center gap-2 mb-3">
          <div className="flex-1 grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/10" role="group" aria-label="Card style">
            {STYLES.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={style === id} onClick={() => setStyle(id)}
                className={`min-h-11 rounded-lg text-sm font-semibold transition-colors ${style === id ? 'bg-white text-black' : 'text-white/80'}`}>
                {label}
              </button>
            ))}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-2xl leading-none text-white/80 min-w-11 min-h-11 -mr-2">&times;</button>
        </div>
        <div className="flex-1 min-h-0 flex items-center justify-center">
          {card
            ? <img key={style} src={card.url} alt={caption} className="nx-vote-in max-h-full max-w-full rounded-2xl" />
            : failed
              ? <p role="alert" className="text-sm text-white/80 text-center">The card could not be made on this device. Close this and try again.</p>
              : <p role="status" className="text-sm text-white/80">Making the card…</p>}
        </div>
        {card && (
          <div className="mt-3 space-y-1">
            <div className="flex gap-2">
              {canShare && <button type="button" className="btn-primary min-h-12 flex-1 justify-center" onClick={() => void share()}>Share</button>}
              <a href={card.url} download={card.file.name} className={`${canShare ? 'btn-secondary' : 'btn-primary'} min-h-12 flex-1 justify-center`}>Save picture</a>
            </div>
            <button type="button" className="btn-ghost min-h-11 w-full justify-center" onClick={() => void copyCaption()}>Copy caption</button>
          </div>
        )}
      </div>
    </div>
  );
}
