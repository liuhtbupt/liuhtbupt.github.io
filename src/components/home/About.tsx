'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useMessages } from '@/lib/i18n/useMessages';
import type { HomePageLocaleData } from './HomePageClient';

interface AboutProps {
  content: string;
  summary?: string;
  title?: string;
  stats: HomePageLocaleData['stats'];
}

export default function About({ content, summary, title, stats }: AboutProps) {
  const { home } = useMessages();
  const [expanded, setExpanded] = useState(false);
  const biography = content.replace(/\{(total|transactions|popular|grantedPatents)\}/g,
    (token, field: keyof typeof stats) => stats[field]?.toString() ?? token);
  const figures = [
    { label: home.papers, value: stats.total },
    { label: 'IEEE Transactions', value: stats.transactions },
    { label: home.popular, value: stats.popular },
    { label: home.patents, value: stats.grantedPatents },
  ].filter(item => item.value !== undefined);

  return (
    <section>
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="section-title">{title || home.about}</h2>
        {summary && (
          <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
            className="inline-flex items-center gap-1 text-sm text-accent hover:underline cursor-pointer">
            {expanded ? home.collapse : home.fullBio}
            <ChevronDown size={15} className={expanded ? 'rotate-180' : ''} />
          </button>
        )}
      </div>
      <div className="academic-copy">
        <ReactMarkdown components={{
          a: props => <a {...props} target="_blank" rel="noopener noreferrer" />,
        }}>{expanded || !summary ? biography : summary}</ReactMarkdown>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-y-4 rounded-lg bg-accent/[0.055] py-4 sm:grid-cols-4">
        {figures.map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse items-center justify-end gap-1 px-1 text-center even:border-l sm:not-first:border-l border-accent/15">
            <dt className="text-[13px] text-neutral-600">{label}</dt>
            <dd className="text-[1.65rem] font-semibold leading-tight tabular-nums text-primary">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
