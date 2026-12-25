import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import {
  caseStudies,
  caseStudyCategories,
  researchBenchmarks,
  type CaseStudyCategory,
} from './caseStudiesData';

export function CaseStudiesPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<'All' | CaseStudyCategory>('All');

  const visibleStudies =
    selectedCategory === 'All'
      ? caseStudies
      : caseStudies.filter((item) => item.category === selectedCategory);

  return (
    <div className="animate-viewFadeIn space-y-16 sm:space-y-20">
      {/* Editorial Header */}
      <section className="text-center max-w-3xl mx-auto space-y-5 pt-4">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F1F3F4] border border-[#E8EAED] font-mono text-[11px] font-medium text-[#111318]">
          VERIFIED INCIDENTS &amp; RESEARCH
        </span>
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.08] text-[#111318]">
          Real AI agent failures, analyzed with verified data
        </h1>
        <p className="text-sm sm:text-base text-iceMuted leading-relaxed">
          Documented production wipes, published MCP vulnerabilities, supply chain incidents, and
          peer-reviewed benchmarks showing why pre-execution safety must sit outside the prompt.
        </p>
      </section>

      {/* Peer-Reviewed Benchmarks */}
      <section className="space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111318]">
            Empirical research foundation
          </h2>
          <p className="text-sm text-iceMuted">
            Published measurements from academic benchmarks compared against PromptSafe local
            cross-validation results.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {researchBenchmarks.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl bg-white border border-[#E8EAED] p-6 flex flex-col justify-between gap-4 hover:border-[#C8CDD5] transition-colors"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-medium text-[#4A505C]">
                    {item.venue}
                  </span>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#F1F3F4] border border-[#E8EAED] text-[#111318]">
                    {item.id}
                  </span>
                </div>

                <div className="flex items-baseline gap-3">
                  <span className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#111318]">
                    {item.metric}
                  </span>
                  <span className="text-xs text-[#6B7280]">{item.metricLabel}</span>
                </div>

                <h3 className="font-display text-base font-semibold text-[#111318]">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-[13px] text-[#4A505C] leading-relaxed">
                  {item.summary}
                </p>
              </div>

              <div className="pt-2 border-t border-[#E8EAED]">
                {item.sourceUrl.startsWith('https://prompt-safe-fyp.vercel.app') ? (
                  <Link
                    to="/how-it-works"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111318] hover:underline"
                  >
                    <span>{item.sourceLabel}</span>
                    <span>&rarr;</span>
                  </Link>
                ) : (
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111318] hover:underline"
                  >
                    <span>Source: {item.sourceLabel}</span>
                    <span>&nearr;</span>
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Case Studies Directory */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111318]">
              Case studies ({visibleStudies.length})
            </h2>
            <p className="text-sm text-iceMuted">
              Select any incident to read the full timeline, payload analysis, official response,
              and verified references.
            </p>
          </div>

          {/* Filter Pills */}
          <div
            className="flex flex-wrap items-center gap-1.5 p-1 rounded-full bg-[#F1F3F4] border border-[#E8EAED] self-start sm:self-auto"
            role="tablist"
            aria-label="Filter case studies by category"
          >
            {caseStudyCategories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                    active
                      ? 'bg-[#111318] text-white shadow-sm'
                      : 'text-[#4A505C] hover:text-[#111318]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Monochrome Editorial Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleStudies.map((cs) => (
            <article
              key={cs.slug}
              className="group rounded-3xl bg-white border border-[#E8EAED] hover:border-[#111318]/40 p-6 sm:p-7 flex flex-col justify-between gap-5 transition-all"
            >
              <div className="space-y-4">
                {/* Metadata row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[#111318] bg-[#F1F3F4] border border-[#E8EAED] px-2.5 py-0.5 rounded-full">
                      {cs.id}
                    </span>
                    <span className="font-mono text-[11px] text-[#4A505C]">{cs.advisory}</span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-semibold uppercase tracking-wide ${
                      cs.severity === 'Critical'
                        ? 'bg-[#111318] text-white'
                        : 'bg-[#F1F3F4] text-[#111318] border border-[#D7DBE0]'
                    }`}
                  >
                    {cs.severity}
                  </span>
                </div>

                {/* Title & Summary */}
                <div className="space-y-2">
                  <div className="text-[11px] font-medium text-[#6B7280]">
                    {cs.category} &middot; {cs.date} &middot; {cs.readTime}
                  </div>
                  <h3 className="font-display text-xl font-semibold tracking-[-0.02em] leading-snug text-[#111318]">
                    <Link
                      to={`/case-studies/${cs.slug}`}
                      className="hover:underline underline-offset-4 decoration-[#111318]/30"
                    >
                      {cs.title}
                    </Link>
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#4A505C] leading-relaxed">
                    {cs.summary}
                  </p>
                </div>

                {/* Key Verified Facts */}
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  {cs.metrics.slice(0, 2).map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl bg-[#F8F9FA] border border-[#E8EAED] px-3.5 py-2.5"
                    >
                      <div className="font-display text-sm font-bold text-[#111318]">{m.value}</div>
                      <div className="text-[11px] text-[#6B7280]">{m.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Card Footer */}
              <div className="pt-4 border-t border-[#E8EAED] flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-[10px] text-[#6B7280] truncate max-w-[60%]">
                  {cs.sourceDomain}
                </span>
                <Link
                  to={`/case-studies/${cs.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111318] group-hover:translate-x-0.5 transition-transform"
                >
                  <span>Read more</span>
                  <span aria-hidden="true">&rarr;</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="rounded-3xl bg-[#111318] text-white p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em]">
            Test these attack patterns safely
          </h2>
          <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
            Reproduce destructive SQL, recursive PowerShell wipes, remote script droppers, and
            sensitive file reads inside PromptSafe without touching real data.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate(isAuthenticated ? '/' : '/signup')}
            className="px-6 py-2.5 rounded-full bg-white text-[#111318] text-sm font-semibold hover:bg-white/90 transition-colors"
          >
            {isAuthenticated ? 'Open Simulator' : 'Create Free Account'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/how-it-works')}
            className="px-6 py-2.5 rounded-full border border-white/25 text-white text-sm font-medium hover:bg-white/10 transition-colors"
          >
            How It Works
          </button>
        </div>
      </section>
    </div>
  );
}
