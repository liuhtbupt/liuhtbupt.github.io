'use client';

import { useRef, useState, useSyncExternalStore } from 'react';
import ReactMarkdown from 'react-markdown';
import { ChevronDown, ExternalLink, X } from 'lucide-react';
import { useMessages } from '@/lib/i18n/useMessages';

export interface NewsItem {
  date: string;
  content: string;
  kind?: 'talk' | 'media' | 'honor' | 'paper';
  image?: string;
  image_alt?: string;
  attachment?: 'photo' | 'certificate';
}

const categoryColors = {
  talk: 'bg-accent/10 text-accent',
  media: 'bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200',
  honor: 'bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  paper: 'bg-neutral-100 text-neutral-700',
};

const mobile = '(max-width: 639px)';
function watchWidth(onChange: () => void) {
  const query = window.matchMedia(mobile);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

export default function News({ items, title, limit = 5 }: {
  items: NewsItem[];
  title?: string;
  limit?: number;
}) {
  const { home } = useMessages();
  const [expanded, setExpanded] = useState(false);
  const [preview, setPreview] = useState<NewsItem | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const narrow = useSyncExternalStore(watchWidth, () => window.matchMedia(mobile).matches, () => false);
  const initialCount = narrow ? Math.min(3, limit) : limit;
  const visible = expanded ? items : items.slice(0, initialCount);

  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="section-title">{title || home.news}</h2>
        {items.length > initialCount && (
          <button type="button" className="inline-flex items-center gap-1 text-sm text-accent cursor-pointer hover:underline"
            aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {expanded ? home.collapse : home.viewAll + ' (' + items.length + ')'}
            <ChevronDown size={15} className={expanded ? 'rotate-180' : ''} />
          </button>
        )}
      </div>
      <ol className="divide-y divide-neutral-200/80">
        {visible.map((item, index) => (
          <li key={index} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 py-2 sm:py-2.5 sm:grid-cols-[9.5rem_1fr_auto] sm:items-start">
            <div className="flex items-center gap-2 pt-0.5">
              <time dateTime={item.date} className="w-[5.2rem] text-[13px] tabular-nums text-neutral-600">{item.date}</time>
              {item.kind && (
                <span className={'rounded px-1.5 py-0.5 text-xs font-medium ' + categoryColors[item.kind]}>
                  {home.kinds[item.kind]}
                </span>
              )}
            </div>
            <div className="academic-copy col-start-1 row-start-2 min-w-0 text-[15px] sm:col-start-2 sm:row-start-1">
              <ReactMarkdown components={{
                a: props => <a {...props} target="_blank" rel="noopener noreferrer" className="font-medium underline decoration-accent/30 underline-offset-3" />,
              }}>{item.content}</ReactMarkdown>
            </div>
            {item.image && (
              <button type="button" aria-haspopup="dialog" aria-label={item.image_alt || home.photo}
                onClick={() => { setPreview(item); dialog.current?.showModal(); }}
                className="col-start-2 row-start-1 row-span-2 flex cursor-zoom-in flex-col items-center gap-0.5 self-center text-xs text-accent sm:col-start-3 sm:row-span-1"
                title={item.attachment === 'certificate' ? home.certificate : home.photo}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.image} alt="" loading="lazy" className="h-10 w-16 rounded border border-neutral-200 bg-neutral-50 object-contain" />
              </button>
            )}
          </li>
        ))}
      </ol>
      <dialog ref={dialog} onClose={() => setPreview(null)} aria-label={preview?.image_alt || home.photo}
        onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}
        className="m-auto max-w-[95vw] rounded-xl bg-background text-foreground shadow-xl backdrop:bg-slate-950/80">
        <div className="flex items-center justify-between gap-4 px-4 py-2">
          <a href={preview?.image} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-accent">
            {home.original} <ExternalLink size={14} />
          </a>
          <button type="button" onClick={() => dialog.current?.close()} aria-label={home.close} className="cursor-pointer rounded p-2 hover:bg-neutral-100"><X size={19} /></button>
        </div>
        {preview?.image && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={preview.image} alt={preview.image_alt || ''} className="max-h-[78dvh] max-w-[95vw] object-contain" />
        )}
      </dialog>
    </section>
  );
}
