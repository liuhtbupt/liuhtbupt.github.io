'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import {
    EnvelopeIcon,
    AcademicCapIcon,
    ChartBarIcon,
    HeartIcon,
    MapPinIcon
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { FileText, Github, Globe2, Linkedin, Users, Radio, Network, Activity, BrainCircuit } from 'lucide-react';
import type { SiteConfig } from '@/lib/config';
import { useMessages } from '@/lib/i18n/useMessages';
import { useSiteVisits } from '@/components/layout/VercountLoader';

// Custom ORCID icon component
const OrcidIcon = ({ className }: { className?: string }) => (
    <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className={className}
        xmlns="http://www.w3.org/2000/svg"
    >
        <path d="M12 0C5.372 0 0 5.372 0 12s5.372 12 12 12 12-5.372 12-12S18.628 0 12 0zM7.369 4.378c.525 0 .947.431.947.947s-.422.947-.947.947a.95.95 0 0 1-.947-.947c0-.525.422-.947.947-.947zm-.722 3.038h1.444v10.041H6.647V7.416zm3.562 0h3.9c3.712 0 5.344 2.653 5.344 5.025 0 2.578-2.016 5.025-5.325 5.025h-3.919V7.416zm1.444 1.303v7.444h2.297c3.272 0 4.022-2.484 4.022-3.722 0-2.016-1.284-3.722-4.097-3.722h-2.222z" />
    </svg>
);

interface ProfileProps {
    author: SiteConfig['author'];
    social: SiteConfig['social'];
    features: SiteConfig['features'];
    researchInterests?: string[];
}

export default function Profile({ author, social, features, researchInterests }: ProfileProps) {
    const messages = useMessages();
    const visits = useSiteVisits();

    const [hasLiked, setHasLiked] = useState(false);
    const [showThanks, setShowThanks] = useState(false);
    useEffect(() => {
        if (!features.enable_likes) return;
        try {
            setHasLiked(localStorage.getItem('haotian-website-user-liked') === 'true');
        } catch {
            // Storage may be disabled by the browser.
        }
    }, [features.enable_likes]);

    useEffect(() => {
        if (!showThanks) return;
        const timer = setTimeout(() => setShowThanks(false), 2000);
        return () => clearTimeout(timer);
    }, [showThanks]);

    const handleLike = () => {
        const newLikedState = !hasLiked;
        setHasLiked(newLikedState);

        setShowThanks(newLikedState);
        try {
            if (newLikedState) localStorage.setItem('haotian-website-user-liked', 'true');
            else localStorage.removeItem('haotian-website-user-liked');
        } catch {
            // Keep the interaction available for this page view.
        }
    };

    const socialLinks = [
        ...(social.academic_homepage ? [{
            name: messages.profile.academicHomepage,
            href: social.academic_homepage,
            icon: Globe2,
        }] : []),
        ...(social.google_scholar ? [{
            name: 'Google Scholar',
            href: social.google_scholar,
            icon: AcademicCapIcon,
        }] : []),
        ...(social.orcid ? [{
            name: 'ORCID',
            href: social.orcid,
            icon: OrcidIcon,
        }] : []),
        ...(social.arxiv ? [{
            name: 'arXiv',
            href: social.arxiv,
            icon: FileText,
        }] : []),
        ...(social.researchgate ? [{
            name: 'ResearchGate',
            href: social.researchgate,
            icon: Users,
        }] : []),
        ...(social.github ? [{
            name: 'GitHub',
            href: social.github,
            icon: Github,
        }] : []),
        ...(social.linkedin ? [{
            name: 'LinkedIn',
            href: social.linkedin,
            icon: Linkedin,
        }] : []),
    ];

    const interestIcons = [Network, Radio, Activity, BrainCircuit];
    const { email, location, location_url: map } = social;

    return (
        <div className="lg:[@media(min-height:860px)]:sticky lg:top-24">
            <div className="flex items-center gap-5 sm:gap-7 lg:block lg:text-center">
                <div className="relative shrink-0 lg:py-2">
                    <svg className="absolute inset-0 hidden h-full w-full text-accent lg:block" viewBox="0 0 264 210" aria-hidden="true">
                        {[0, 1].map(side => (
                            <g key={side} transform={side ? 'translate(264 210) rotate(180)' : undefined}>
                                {[18, 31, 44, 57, 70].map(r => (
                                    <circle key={r} cx="73" cy="102" r={r} fill="none" stroke="currentColor" opacity=".16" />
                                ))}
                                <path d="M9 74L33 43L64 65M9 74L46 117L18 155L57 172" stroke="currentColor" opacity=".28" fill="none" />
                                <g fill="currentColor" opacity=".6">
                                    <circle cx="9" cy="74" r="3" /><circle cx="33" cy="43" r="2.5" />
                                    <circle cx="46" cy="117" r="3" /><circle cx="18" cy="155" r="2.5" />
                                </g>
                            </g>
                        ))}
                    </svg>
                    <Image src={author.avatar} alt={author.name} width={300} height={420} priority
                        className="relative mx-auto w-24 rounded-lg shadow-sm ring-4 ring-background sm:w-28 lg:w-36" />
                </div>
                <div className="min-w-0 lg:mt-4">
                    <h1 className="font-serif text-3xl font-bold text-primary">{author.name}</h1>
                    <p className="mt-1 text-base font-medium text-accent">{author.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-neutral-600">{author.institution}</p>
                </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm">
                <span className="inline-flex items-center gap-1.5 text-neutral-600" aria-live="polite">
                    <ChartBarIcon className="h-4 w-4 text-accent" aria-hidden="true" />
                    {messages.footer.visits}
                    <strong className="font-semibold tabular-nums text-accent">{visits ?? '—'}</strong>
                </span>
                {features.enable_likes && (
                    <button type="button" onClick={handleLike} aria-pressed={hasLiked}
                        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-neutral-200 px-3 font-medium text-neutral-700 hover:text-red-500 aria-pressed:border-red-400/40 aria-pressed:bg-red-400/10 aria-pressed:text-red-600 dark:aria-pressed:text-red-400">
                        {hasLiked ? <HeartSolidIcon className="h-4 w-4" /> : <HeartIcon className="h-4 w-4" />}
                        {showThanks ? messages.profile.thanks : hasLiked ? messages.profile.liked : messages.profile.like}
                    </button>
                )}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-neutral-600 lg:flex-col">
                {email && <a href={'mailto:' + email} className="inline-flex items-center gap-2 hover:text-accent">
                    <EnvelopeIcon className="h-4 w-4" />{email}
                </a>}
                {location && <a href={map} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-accent">
                    <MapPinIcon className="h-4 w-4" />{location}
                </a>}
            </div>
            <div className="mt-3 flex flex-wrap gap-1 text-neutral-600 lg:justify-center">
                {socialLinks.map(link => {
                    const Icon = link.icon;
                    return (
                        <a key={link.name} href={link.href} target="_blank" rel="noopener noreferrer"
                            className="rounded-md p-2 hover:bg-accent/10 hover:text-accent" title={link.name} aria-label={link.name}>
                            <Icon className="h-5 w-5" />
                        </a>
                    );
                })}
            </div>
            {researchInterests?.length ? (
                <div className="mt-4 border-t border-neutral-200 pt-4">
                    <h2 className="font-serif text-lg font-bold text-primary">{messages.profile.researchInterests}</h2>
                    <ul className="mt-3 grid gap-2.5 text-sm text-neutral-700 grid-cols-2 lg:grid-cols-1">
                        {researchInterests.map((interest, i) => {
                            const Icon = interestIcons[i] || Radio;
                            return <li key={interest} className="flex items-center gap-2.5">
                                <Icon size={17} className="shrink-0 text-accent" aria-hidden />{interest}
                            </li>;
                        })}
                    </ul>
                </div>
            ) : null}
        </div>
    );
}
