'use client';

import { useState, useMemo, useRef } from 'react';
import { ExternalLink, X, ZoomIn } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import {
    MagnifyingGlassIcon,
    FunnelIcon,
    BookOpenIcon,
    ClipboardDocumentIcon,
    DocumentTextIcon
} from '@heroicons/react/24/outline';
import { Publication } from '@/types/publication';
import { PublicationPageConfig } from '@/types/page';
import { cn } from '@/lib/utils';
import { useMessages } from '@/lib/i18n/useMessages';
import { useLocaleStore } from '@/lib/stores/localeStore';
import FormattedBibTeXText from './FormattedBibTeXText';
import ScholarStats from './ScholarStats';

interface PublicationsListProps {
    config: PublicationPageConfig;
    publications: Publication[];
    embedded?: boolean;
    showControls?: boolean;
}

export default function PublicationsList({ config, publications, embedded = false, showControls = true }: PublicationsListProps) {
    const messages = useMessages();
    const locale = useLocaleStore((state) => state.locale);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedYear, setSelectedYear] = useState<number | 'all'>('all');
    const [selectedType, setSelectedType] = useState<string | 'all'>('all');
    const [selectedAuthorship, setSelectedAuthorship] = useState<'all' | 'first' | 'student-first' | 'corresponding'>('all');
    const [showFilters, setShowFilters] = useState(false);
    const dialog = useRef<HTMLDialogElement>(null);
    const [preview, setPreview] = useState<Publication | null>(null);
    const filterCount = [selectedYear, selectedType, selectedAuthorship].filter(value => value !== 'all').length;
    const zh = locale === 'zh';
    const [expandedBibtexId, setExpandedBibtexId] = useState<string | null>(null);
    const [expandedAbstractId, setExpandedAbstractId] = useState<string | null>(null);

    // Extract unique years and types for filters
    const years = useMemo(() => {
        const uniqueYears = Array.from(new Set(publications.map(p => p.year)));
        return uniqueYears.sort((a, b) => b - a);
    }, [publications]);

    const types = useMemo(() => {
        const uniqueTypes = Array.from(new Set(publications.map(p => p.type)));
        return uniqueTypes.sort();
    }, [publications]);

    // Filter publications
    const filteredPublications = useMemo(() => {
        return publications.filter(pub => {
            const matchesSearch =
                pub.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                pub.authors.some(author => author.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
                pub.journal?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                pub.conference?.toLowerCase().includes(searchQuery.toLowerCase());

            const matchesYear = selectedYear === 'all' || pub.year === selectedYear;
            const matchesType = selectedType === 'all' || pub.type === selectedType;
            const matchesAuthorship =
                selectedAuthorship === 'all' ||
                (selectedAuthorship === 'first' && pub.isFirstAuthor) ||
                (selectedAuthorship === 'student-first' && pub.isStudentFirstAuthor) ||
                (selectedAuthorship === 'corresponding' && pub.isCorrespondingAuthor);

            return matchesSearch && matchesYear && matchesType && matchesAuthorship;
        });
    }, [publications, searchQuery, selectedYear, selectedType, selectedAuthorship]);

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0 }}
        >
            <div className={showControls ? "mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1" : "mb-4 pr-24"}>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    {embedded ? <h2 className="section-title">{config.title}</h2> : <h1 className="text-3xl sm:text-4xl font-serif font-bold text-primary">{config.title}</h1>}
                    {showControls && (
                        <span className="rounded-full border border-accent/20 bg-accent/10 px-3 py-1 text-sm font-semibold text-accent-dark dark:text-accent-light">
                            {messages.publications.total.replace('{count}', String(publications.length))}
                        </span>
                    )}
                </div>
                {config.description && (
                    <p className="text-xs sm:text-sm text-neutral-600">
                        {config.description}
                    </p>
                )}
            </div>

            {showControls && <ScholarStats publications={publications} />}
            {showControls && <div className="mb-5 space-y-3">
                <div className="flex gap-2 sm:gap-3">
                    <div className="relative min-w-0 flex-1">
                        <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-neutral-400" />
                        <input
                            type="search"
                            aria-label={messages.publications.searchPlaceholder}
                            placeholder={zh ? '搜索论文' : 'Search papers'}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="h-11 w-full pl-10 pr-2 rounded-lg border border-neutral-200 bg-background focus:ring-2 focus:ring-accent focus:border-transparent"
                        />
                    </div>
                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        aria-expanded={showFilters}
                        className={cn(
                            "flex shrink-0 items-center justify-center gap-1.5 px-3 text-sm font-medium rounded-lg border cursor-pointer",
                            showFilters || filterCount
                                ? "bg-accent text-white border-accent"
                                : "bg-background border-neutral-200 text-neutral-600 hover:border-accent hover:text-accent"
                        )}
                    >
                        <FunnelIcon className="h-4 w-4" />
                        {messages.publications.filters}
                        {filterCount > 0 && <span>({filterCount})</span>}
                    </button>
                </div>

                {showFilters && (
                    <div className="grid grid-cols-2 gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3 sm:grid-cols-3">
                        <label className="text-sm text-neutral-600">
                            {messages.publications.year}
                            <select value={selectedYear} onChange={e => setSelectedYear(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                                className="mt-1 block h-11 w-full rounded-md border border-neutral-200 bg-background px-2 text-base text-primary">
                                <option value="all">{messages.common.all}</option>
                                {years.map(year => <option key={year} value={year}>{year}</option>)}
                            </select>
                        </label>
                        <label className="text-sm text-neutral-600">
                            {messages.publications.type}
                            <select value={selectedType} onChange={e => setSelectedType(e.target.value)}
                                className="mt-1 block h-11 w-full rounded-md border border-neutral-200 bg-background px-2 text-base text-primary">
                                <option value="all">{messages.common.all}</option>
                                {types.map(type => <option key={type} value={type}>{messages.publications.typeLabels[type] || type}</option>)}
                            </select>
                        </label>
                        <label className="col-span-2 text-sm text-neutral-600 sm:col-span-1">
                            {messages.publications.authorship}
                            <select value={selectedAuthorship} onChange={e => setSelectedAuthorship(e.target.value as typeof selectedAuthorship)}
                                className="mt-1 block h-11 w-full rounded-md border border-neutral-200 bg-background px-2 text-base text-primary">
                                <option value="all">{messages.common.all}</option>
                                <option value="first">{messages.publications.firstAuthor}</option>
                                <option value="student-first">{messages.publications.studentFirstAuthor}</option>
                                <option value="corresponding">{messages.publications.correspondingAuthor}</option>
                            </select>
                        </label>
                    </div>
                )}
                {(filterCount > 0 || searchQuery) && (
                    <div className="flex items-center justify-between text-sm">
                        <span role="status" className="text-neutral-600">
                            {zh ? `找到 ${filteredPublications.length} 篇` : `${filteredPublications.length} results`}
                        </span>
                        <button type="button" className="cursor-pointer py-1 text-accent hover:underline"
                            onClick={() => { setSearchQuery(''); setSelectedYear('all'); setSelectedType('all'); setSelectedAuthorship('all'); }}>
                            {zh ? '清除条件' : 'Clear all'}
                        </button>
                    </div>
                )}
            </div>}

            {/* Publications Grid */}
            <div className="space-y-6">
                {filteredPublications.length === 0 ? (
                    <div className="text-center py-12 text-neutral-500">
                        {messages.publications.noResults}
                    </div>
                ) : (
                    filteredPublications.map(pub => (
                        <motion.div
                            key={pub.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2 }}
                            className={showControls ? "card-bg rounded-xl border border-neutral-200 p-3.5 sm:p-5" : "border-t border-neutral-200 pt-4 sm:pt-5"}
                        >
                            <div className="flow-root md:flex md:gap-5">
                                {pub.preview ? (
                                    <figure className="float-right mb-2 ml-3 w-[32%] max-w-36 shrink-0 md:float-none md:m-0 md:w-44 md:max-w-none">
                                        <button type="button" aria-haspopup="dialog"
                                            aria-label={(zh ? '放大配图：' : 'Enlarge figure for ') + pub.title}
                                            onClick={() => { setPreview(pub); dialog.current?.showModal(); }}
                                            className="group block w-full aspect-[4/3] relative cursor-zoom-in rounded-lg overflow-hidden bg-white ring-1 ring-neutral-200">
                                            <Image
                                                src={`/papers/${pub.preview}`}
                                                alt={pub.title}
                                                fill
                                                className="object-contain"
                                                sizes="(max-width: 767px) 32vw, 176px"
                                            />
                                            <ZoomIn aria-hidden size={20} className="absolute bottom-1 right-1 rounded bg-white/90 p-0.5 text-slate-700 md:opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" />
                                        </button>
                                        {pub.preview.endsWith('.schematic.svg') ? (
                                            <figcaption className="mt-1.5 text-center text-xs text-neutral-500 dark:text-neutral-400">
                                                {locale === 'zh' ? '研究示意图' : 'Schematic'}
                                            </figcaption>
                                        ) : pub.previewCcBy && pub.doi ? (
                                            <figcaption className="mt-1.5 text-center text-xs text-neutral-500 dark:text-neutral-400">
                                                <a href={`https://doi.org/${pub.doi}`} className="hover:underline">{pub.previewCcBy}</a>
                                                {' · '}
                                                <a href="https://creativecommons.org/licenses/by/4.0/" className="hover:underline">CC BY 4.0</a>
                                            </figcaption>
                                        ) : null}
                                    </figure>
                                ) : null}
                                <div className="min-w-0 flex-grow">
                                    <h3 className={`${embedded ? "sm:text-lg" : "sm:text-xl"} text-base font-semibold text-primary mb-2 leading-snug [overflow-wrap:anywhere]`}>
                                        <FormattedBibTeXText nodes={pub.titleNodes} fallback={pub.title} />
                                    </h3>
                                    {pub.badges && pub.badges.length > 0 && (
                                        <div className="flex flex-wrap gap-2 mb-2" aria-label="Publication highlights">
                                            {pub.badges.map((badge) => {
                                                const normalized = badge.toLowerCase();
                                                const label = normalized === 'popular paper'
                                                    ? messages.publications.popularPaper
                                                    : normalized === 'popular article since publication'
                                                        ? messages.publications.popularArticleSincePublication
                                                        : normalized === 'best paper award'
                                                            ? messages.publications.bestPaperAward
                                                            : badge;

                                                return (
                                                    <span
                                                        key={badge}
                                                        className="inline-flex items-center gap-1.5 rounded bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                                                    >
                                                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
                                                        {label}
                                                    </span>
                                                );
                                            })}
                                        </div>
                                    )}
                                    <p className={`${embedded ? "" : "sm:text-base"} clear-right text-sm text-neutral-600 mb-2`}>
                                        {pub.authors.map((author, idx) => (
                                            <span key={idx}>
                                                <span className={`${author.isHighlighted ? 'font-semibold text-accent' : ''} ${author.isCoAuthor ? `underline underline-offset-4 ${author.isHighlighted ? 'decoration-accent' : 'decoration-neutral-400'}` : ''}`}>
                                                    {author.name}
                                                </span>
                                                {author.isCorresponding && (
                                                    <sup className={`ml-0 ${author.isHighlighted ? 'text-accent' : 'text-neutral-600 dark:text-neutral-600'}`}>†</sup>
                                                )}
                                                {idx < pub.authors.length - 1 && ', '}
                                            </span>
                                        ))}
                                    </p>
                                    <p className="text-sm font-medium text-neutral-800 dark:text-neutral-600 mb-3">
                                        {pub.journal || pub.conference}
                                        {!(pub.journal || pub.conference)?.includes(String(pub.year)) && ' ' + pub.year}
                                    </p>

                                    {pub.description && (
                                        <p className="text-sm text-neutral-600 dark:text-neutral-500 mb-4 line-clamp-3">
                                            {pub.description}
                                        </p>
                                    )}

                                    <div className="flex flex-wrap gap-2 mt-auto">
                                        {pub.doi ? (
                                            <a
                                                href={`https://doi.org/${pub.doi}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center px-3 py-1 rounded-md text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-accent hover:text-white transition-colors"
                                            >
                                                DOI
                                            </a>
                                        ) : (
                                            <span className="inline-flex items-center px-3 py-1 rounded-md text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-400 cursor-not-allowed" title={messages.publications.doiUnavailable}>
                                                DOI —
                                            </span>
                                        )}
                                        {pub.code && (
                                            <a
                                                href={pub.code}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center px-3 py-1 rounded-md text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-accent hover:text-white transition-colors"
                                            >
                                                {messages.publications.code}
                                            </a>
                                        )}
                                        {pub.abstract || pub.summary ? <button
                                            onClick={() => setExpandedAbstractId(expandedAbstractId === pub.id ? null : pub.id)}
                                            className={cn(
                                                "inline-flex items-center px-3 py-1 rounded-md text-xs font-medium transition-colors",
                                                expandedAbstractId === pub.id
                                                    ? "bg-accent text-white"
                                                    : "bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-accent hover:text-white"
                                            )}
                                        >
                                            <DocumentTextIcon className="h-3 w-3 mr-1.5" />
                                            {pub.abstract ? messages.publications.abstract : messages.publications.summary}
                                        </button> : pub.url && (
                                            <a href={pub.url} target="_blank" rel="noopener noreferrer"
                                                className="rounded-md bg-neutral-100 px-3 py-1 text-xs font-medium text-accent hover:underline">
                                                {messages.publications.abstract} ↗
                                            </a>
                                        )}
                                        {pub.bibtex && (
                                            <button
                                                onClick={() => setExpandedBibtexId(expandedBibtexId === pub.id ? null : pub.id)}
                                                className={cn(
                                                    "inline-flex items-center px-3 py-1 rounded-md text-xs font-medium transition-colors",
                                                    expandedBibtexId === pub.id
                                                        ? "bg-accent text-white"
                                                        : "bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-accent hover:text-white"
                                                )}
                                            >
                                                <BookOpenIcon className="h-3 w-3 mr-1.5" />
                                                {messages.publications.bibtex}
                                            </button>
                                        )}
                                    </div>

                                    {(pub.citations !== undefined || pub.casZone || pub.quartile || pub.impactFactor !== undefined) && (
                                        <div className="mt-3 ml-auto flex flex-wrap justify-end gap-2" aria-label="Publication metrics">
                                            {pub.citations !== undefined && (
                                                <span
                                                    className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 dark:border-sky-900/70 dark:bg-sky-950/40 dark:text-sky-300"
                                                    title="Google Scholar"
                                                >
                                                    {messages.publications.citations.replace('{count}', String(pub.citations))}
                                                </span>
                                            )}
                                            {pub.casZone && pub.casYear && (
                                                <span className={cn(
                                                    "rounded-full border px-2.5 py-1 text-xs font-semibold",
                                                    pub.casZone === 1
                                                        ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-300"
                                                        : "border-accent/20 bg-accent/10 text-accent-dark dark:text-accent-light"
                                                )}>
                                                    {locale === 'zh' ? '中科院' : 'CAS'} {pub.casZone} {locale === 'zh' ? '区' : 'Zone'}{pub.casTop ? ' Top' : ''}（{pub.casYear}{locale === 'zh' ? '版' : ''}）
                                                </span>
                                            )}
                                            {pub.quartile && pub.jcrYear && (
                                                <span className="rounded-full border border-accent/20 bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent-dark dark:text-accent-light">
                                                    JCR {pub.quartile}（{pub.jcrYear}）
                                                </span>
                                            )}
                                            {pub.impactFactor !== undefined && pub.impactFactorYear && (
                                                <span className="rounded-full border border-accent/20 bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent-dark dark:text-accent-light">
                                                    IF {pub.impactFactor}（{pub.impactFactorYear}）
                                                </span>
                                            )}
                                        </div>
                                    )}

                                    <AnimatePresence>
                                        {expandedAbstractId === pub.id ? (
                                            <motion.div
                                                key="abstract"
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                exit={{ opacity: 0, height: 0 }}
                                                className="overflow-hidden mt-4"
                                            >
                                                <div className="bg-neutral-50 dark:bg-neutral-800 rounded-lg p-4 border border-neutral-200 dark:border-neutral-700">
                                                    <p className="text-sm text-neutral-600 dark:text-neutral-500 leading-relaxed">
                                                        {pub.abstract || pub.summary}
                                                    </p>
                                                </div>
                                            </motion.div>
                                        ) : null}
                                        {expandedBibtexId === pub.id && pub.bibtex ? (
                                            <motion.div
                                                key="bibtex"
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                exit={{ opacity: 0, height: 0 }}
                                                className="overflow-hidden mt-4"
                                            >
                                                <div className="relative bg-neutral-50 dark:bg-neutral-800 rounded-lg p-4 border border-neutral-200 dark:border-neutral-700">
                                                    <pre className="text-xs text-neutral-600 dark:text-neutral-500 overflow-x-auto whitespace-pre-wrap font-mono">
                                                        {pub.bibtex}
                                                    </pre>
                                                    <button
                                                        onClick={() => {
                                                            navigator.clipboard.writeText(pub.bibtex || '');
                                                            // Optional: Show copied feedback
                                                        }}
                                                        className="absolute top-2 right-2 p-1.5 rounded-md bg-white dark:bg-neutral-700 text-neutral-500 hover:text-accent shadow-sm border border-neutral-200 dark:border-neutral-600 transition-colors"
                                                        title={messages.common.copyToClipboard}
                                                    >
                                                        <ClipboardDocumentIcon className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </motion.div>
                                        ) : null}
                                    </AnimatePresence>
                                </div>
                            </div>
                        </motion.div>
                    ))
                )}
            </div>
            <dialog ref={dialog} onClose={() => setPreview(null)} aria-label={preview?.title}
                onClick={event => { if (event.target === dialog.current) dialog.current?.close(); }}
                className="m-auto w-fit max-w-[95vw] rounded-xl bg-background text-foreground shadow-xl backdrop:bg-slate-950/80">
                <div className="flex items-center justify-between gap-3 px-4 py-2">
                    <a href={preview?.preview ? '/papers/' + preview.preview : undefined} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm text-accent">
                        {messages.home.original} <ExternalLink size={14} />
                    </a>
                    <button type="button" onClick={() => dialog.current?.close()} aria-label={messages.home.close}
                        className="cursor-pointer rounded p-2 hover:bg-neutral-100"><X size={19} /></button>
                </div>
                {preview?.preview && (
                    <div className="relative h-[min(70dvh,70vw)] w-[min(94vw,1050px)] bg-white">
                        <Image fill src={'/papers/' + preview.preview} alt={preview.title} sizes="94vw" className="object-contain" />
                    </div>
                )}
            </dialog>
        </motion.div>
    );
}
