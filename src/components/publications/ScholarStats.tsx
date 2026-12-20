import { BarChart3, ChevronDown, ExternalLink } from 'lucide-react';
import stats from '../../../content/scholar.json';
import type { Publication } from '@/types/publication';
import { useLocaleStore } from '@/lib/stores/localeStore';

export default function ScholarStats({ publications }: { publications: Publication[] }) {
    const zh = useLocaleStore(state => state.locale) === 'zh';
    const counts = new Map<number, number>();
    for (const { year } of publications) {
        counts.set(year, (counts.get(year) ?? 0) + 1);
    }
    const citations: Record<string, number> = stats.yearlyCitations;
    const years = [...new Set([...counts.keys(), ...Object.keys(citations).map(Number)])].sort((a, b) => a - b);
    const maxPapers = Math.max(1, ...counts.values());
    const maxCitations = Math.max(1, ...Object.values(citations));
    const figures = [
        [zh ? '总引用' : 'Citations', stats.citations],
        ['h-index', stats.hIndex],
        ['i10-index', stats.i10Index],
    ];

    return (
        <section className="mb-4 rounded-xl border border-neutral-200 bg-accent/[0.035] px-3 sm:px-5" aria-label="Google Scholar">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-3 pb-2.5 sm:py-4">
                <div className="flex w-full items-center justify-between gap-1 sm:block sm:w-auto">
                    <a className="inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline"
                        href={stats.profile} target="_blank" rel="noopener noreferrer">
                        Google Scholar <ExternalLink size={13} aria-hidden />
                    </a>
                    <time dateTime={stats.updated} className="block text-xs text-neutral-600">{stats.updated}</time>
                </div>
                <dl className="grid w-full grid-cols-3 divide-x divide-neutral-200 sm:w-auto sm:min-w-[55%]">
                    {figures.map(([label, value]) => (
                        <div key={label} className="flex flex-col-reverse items-center gap-0.5">
                            <dt className="text-xs text-neutral-600 sm:text-sm">{label}</dt>
                            <dd className="text-xl font-semibold leading-tight tabular-nums text-primary sm:text-2xl">{value}</dd>
                        </div>
                    ))}
                </dl>
            </div>
            <details className="group border-t border-neutral-200">
                <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 text-sm font-medium text-accent [&::-webkit-details-marker]:hidden">
                    <BarChart3 size={16} aria-hidden />
                    {zh ? '年度发文与引用趋势' : 'Publications and citations by year'}
                    <ChevronDown size={16} className="ml-auto shrink-0 group-open:rotate-180" aria-hidden />
                </summary>
                <table className="w-full table-fixed text-left text-sm tabular-nums">
                    <thead className="text-xs text-neutral-600">
                        <tr>
                            <th className="w-12 py-2 font-medium sm:w-20">{zh ? '年份' : 'Year'}</th>
                            <th className="pr-4 font-medium">{zh ? '发表论文' : 'Papers published'}</th>
                            <th className="font-medium">{zh ? '当年被引' : 'Citations received'}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {years.map(year => (
                            <tr key={year}>
                                <th scope="row" className="py-1.5 font-medium">{year}</th>
                                <td className="pr-4 sm:pr-10"><Bar value={counts.get(year) ?? 0} max={maxPapers} color="bg-accent" /></td>
                                <td><Bar value={citations[year]} max={maxCitations} color="bg-teal-600 dark:bg-teal-400" /></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p className="py-3 text-xs leading-relaxed text-neutral-600">
                    {zh ? '发文量按本站全部论文统计，被引次数来自 Google Scholar 个人主页。两列分别按各自峰值缩放。'
                        : 'Site publications and Google Scholar citations use separate scales. '}
                    {Object.values(citations).reduce((a, b) => a + b, 0) !== stats.citations &&
                        (zh ? 'Scholar 年度图合计与总引用数有差异，均按原值展示。' : 'Scholar’s annual counts differ from its total. Both are shown as reported.')}
                </p>
            </details>
        </section>
    );
}

function Bar({ value, max, color }: { value?: number; max: number; color: string }) {
    return (
        <div className="flex items-center gap-2">
            <div aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-200">
                <div className={`h-full rounded-full ${color}`} style={{ width: `${100 * (value ?? 0) / max}%` }} />
            </div>
            <span className="min-w-6 text-right font-medium">{value ?? '—'}</span>
        </div>
    );
}
