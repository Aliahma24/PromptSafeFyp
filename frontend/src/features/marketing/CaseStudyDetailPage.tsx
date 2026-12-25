import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import { caseStudies, getCaseStudyBySlug } from './caseStudiesData';

export function CaseStudyDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const study = slug ? getCaseStudyBySlug(slug) : undefined;
  const currentIndex = study ? caseStudies.findIndex((c) => c.slug === study.slug) : -1;
  const prevStudy = currentIndex > 0 ? caseStudies[currentIndex - 1] : undefined;
  const nextStudy =
    currentIndex >= 0 && currentIndex < caseStudies.length - 1
      ? caseStudies[currentIndex + 1]
      : undefined;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [slug]);

  if (!study) {
    return (
      <div className="max-w-xl mx-auto py-20 text-center space-y-5 animate-viewFadeIn">
        <div className="font-mono text-xs text-[#6B7280]">404 CASE STUDY NOT FOUND</div>
        <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-[#111318]">
          That case study does not exist
        </h1>
        <p className="text-sm text-[#4A505C]">
          Return to the case study library to browse verified AI agent incidents and CVEs.
        </p>
        <Link to="/case-studies" className="btn-solid px-6 py-2.5 text-sm inline-block">
          Back to Case Studies
        </Link>
      </div>
    );
  }

  return (
    <article className="animate-viewFadeIn max-w-4xl mx-auto space-y-12 sm:space-y-14">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Link
          to="/case-studies"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#4A505C] hover:text-[#111318] transition-colors"
        >
          <span aria-hidden="true">&larr;</span>
          <span>All Case Studies</span>
        </Link>
        <span className="font-mono text-[11px] text-[#6B7280]">
          {study.id} &middot; {study.readTime}
        </span>
      </div>

      {/* Article Header */}
      <header className="space-y-6 pb-8 border-b border-[#E8EAED]">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full font-mono text-[11px] font-semibold uppercase tracking-wide ${
              study.severity === 'Critical'
                ? 'bg-[#111318] text-white'
                : 'bg-[#F1F3F4] text-[#111318] border border-[#D7DBE0]'
            }`}
          >
            {study.severity}
          </span>
          <span className="px-3 py-1 rounded-full bg-[#F8F9FA] border border-[#E8EAED] font-mono text-[11px] text-[#111318]">
            {study.advisory}
          </span>
          <span className="px-3 py-1 rounded-full bg-[#F8F9FA] border border-[#E8EAED] text-[11px] text-[#4A505C]">
            {study.category}
          </span>
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.1] text-[#111318]">
          {study.title}
        </h1>

        <p className="text-base sm:text-lg text-[#4A505C] leading-relaxed">{study.subtitle}</p>

        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#6B7280]">
          <div>
            <span className="font-semibold text-[#111318]">Date:</span> {study.date}
          </div>
          <div>
            <span className="font-semibold text-[#111318]">Affected:</span> {study.affected}
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          {study.metrics.map((m) => (
            <div
              key={m.label}
              className="rounded-2xl bg-[#F8F9FA] border border-[#E8EAED] p-4 space-y-1"
            >
              <div className="font-display text-lg sm:text-xl font-bold tracking-[-0.02em] text-[#111318]">
                {m.value}
              </div>
              <div className="text-[11px] text-[#6B7280]">{m.label}</div>
            </div>
          ))}
        </div>
      </header>

      {/* Executive Summary */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#111318]">
          What happened
        </h2>
        <div className="space-y-4 text-sm sm:text-[15px] text-[#333944] leading-relaxed">
          {study.executiveSummary.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>
      </section>

      {/* Timeline */}
      <section className="space-y-5">
        <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#111318]">
          Incident timeline
        </h2>
        <ol className="relative border-l border-[#D7DBE0] pl-6 space-y-5 ml-2">
          {study.timeline.map((step, idx) => (
            <li key={idx} className="relative space-y-1">
              <span
                aria-hidden="true"
                className="absolute -left-[29px] top-1.5 w-2.5 h-2.5 rounded-full bg-[#111318] ring-4 ring-white"
              />
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#4A505C]">
                {step.date}
              </div>
              <p className="text-sm text-[#333944] leading-relaxed">{step.event}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Attack Vector Code Block */}
      <section className="space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wide text-[#4A505C]">
          {study.attackVectorLabel}
        </div>
        <pre className="p-5 rounded-2xl bg-[#111318] text-[#F1F3F4] font-mono text-xs sm:text-[13px] leading-relaxed overflow-x-auto border border-[#1E222A]">
          <code>{study.attackVector}</code>
        </pre>
      </section>

      {/* Root Cause & Outcome */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="rounded-3xl bg-[#F8F9FA] border border-[#E8EAED] p-6 space-y-4">
          <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-[#111318]">
            Root cause analysis
          </h2>
          <ul className="space-y-3 text-xs sm:text-[13px] text-[#333944] leading-relaxed">
            {study.rootCause.map((item, idx) => (
              <li key={idx} className="flex gap-2.5">
                <span className="font-mono text-[11px] text-[#6B7280] shrink-0 pt-0.5">
                  0{idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-3xl bg-white border border-[#E8EAED] p-6 space-y-4">
          <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-[#111318]">
            Outcome &amp; response
          </h2>
          <ul className="space-y-3 text-xs sm:text-[13px] text-[#333944] leading-relaxed">
            {study.realWorldOutcome.map((item, idx) => (
              <li key={idx} className="flex gap-2.5">
                <span className="font-mono text-[11px] text-[#6B7280] shrink-0 pt-0.5">
                  0{idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Monochrome Without vs With PromptSafe */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#111318]">
          How PromptSafe prevents this failure
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-3xl bg-[#F8F9FA] border border-[#E8EAED] p-6 space-y-2.5">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#4A505C]">
              Without PromptSafe
            </div>
            <p className="text-xs sm:text-sm text-[#333944] leading-relaxed">
              {study.withoutPromptSafe}
            </p>
          </div>

          <div className="rounded-3xl bg-[#111318] border border-[#111318] p-6 space-y-3 text-white">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wide text-white/70">
              With PromptSafe
            </div>
            <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
              {study.withPromptSafe}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {study.promptSafeLayers.map((layer) => (
                <span
                  key={layer}
                  className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 font-mono text-[10px] text-white/85"
                >
                  {layer}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Try in Simulator */}
      {study.simulatorCommand && (
        <section className="rounded-3xl bg-[#F8F9FA] border border-[#E8EAED] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1.5 min-w-0">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#4A505C]">
              Reproduce safely in sandbox
            </div>
            <code className="block font-mono text-xs sm:text-sm text-[#111318] break-all">
              {study.simulatorCommand.command}
            </code>
            <p className="text-xs text-[#6B7280]">{study.simulatorCommand.note}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate(isAuthenticated ? '/' : '/signup')}
            className="btn-solid px-5 py-2.5 text-xs sm:text-sm shrink-0 self-start sm:self-center"
          >
            {isAuthenticated ? 'Test in Simulator' : 'Sign Up to Test'}
          </button>
        </section>
      )}

      {/* Key Lessons */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#111318]">
          Engineering takeaways
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {study.lessons.map((lesson, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-white border border-[#E8EAED] p-4 flex gap-3 items-start"
            >
              <span className="w-6 h-6 rounded-full bg-[#111318] text-white font-mono text-[11px] font-semibold flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <p className="text-xs sm:text-[13px] text-[#333944] leading-relaxed">{lesson}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Verified Sources */}
      <section className="rounded-3xl bg-[#F8F9FA] border border-[#E8EAED] p-6 sm:p-7 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#111318]">Verified sources</h2>
        <ul className="space-y-2.5">
          {study.sources.map((src) => (
            <li
              key={src.url + src.label}
              className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px] pb-2.5 border-b border-[#E8EAED] last:border-0 last:pb-0"
            >
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#111318] hover:underline underline-offset-4"
              >
                {src.label} &nearr;
              </a>
              <span className="font-mono text-[11px] text-[#6B7280]">{src.publisher}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Prev / Next Navigation */}
      <nav className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#E8EAED]">
        {prevStudy ? (
          <Link
            to={`/case-studies/${prevStudy.slug}`}
            className="rounded-2xl bg-white border border-[#E8EAED] hover:border-[#111318]/40 p-5 space-y-1 transition-colors"
          >
            <div className="font-mono text-[10px] uppercase tracking-wide text-[#6B7280]">
              &larr; Previous
            </div>
            <div className="font-display text-sm font-semibold text-[#111318] line-clamp-2">
              {prevStudy.title}
            </div>
          </Link>
        ) : (
          <div />
        )}
        {nextStudy && (
          <Link
            to={`/case-studies/${nextStudy.slug}`}
            className="rounded-2xl bg-white border border-[#E8EAED] hover:border-[#111318]/40 p-5 space-y-1 sm:text-right transition-colors"
          >
            <div className="font-mono text-[10px] uppercase tracking-wide text-[#6B7280]">
              Next &rarr;
            </div>
            <div className="font-display text-sm font-semibold text-[#111318] line-clamp-2">
              {nextStudy.title}
            </div>
          </Link>
        )}
      </nav>
    </article>
  );
}
