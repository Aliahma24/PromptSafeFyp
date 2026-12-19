"""HomePage view renderer. Mirrors frontend/src/features/home/view/HomePage.tsx."""
from django.utils.html import escape
from src.app.layout.app_layout import render_logo_mark, render_page
from src.features.home.view.feature_showcase_cards import render_feature_showcase_cards
from src.features.home.viewmodel.prompt_composer_vm import get_home_view_state
from src.shared.components.particle_field_canvas import render_particle_canvas


def home_page(request):
    vm = get_home_view_state()
    active_agent = vm["active_agent"]

    agent_buttons = "".join(
        f'<button type="button" data-agent-btn="{escape(a)}" '
        f'class="px-3.5 py-1.5 rounded-full text-xs font-medium transition-all '
        f'{"bg-white text-iceText shadow-sm border border-midnightBorder" if active_agent == a else "text-iceMuted hover:text-iceText border border-transparent"}">'
        f'{escape(a)}</button>'
        for a in vm["agents"]
    )
    preset_buttons = "".join(
        f'<button type="button" data-preset-type="{escape(p["type"])}" '
        f'data-preset-command="{escape(p["command"])}" '
        f'class="px-3 py-1 rounded-full bg-midnightPanel border border-midnightBorder hover:border-midnightBorderBright text-iceMuted hover:text-iceText transition-colors">'
        f'{escape(p["label"])}</button>'
        for p in vm["presets"]
    )

    content = f"""
<div class="animate-viewFadeIn">
  <section class="relative overflow-hidden min-h-[calc(100vh-108px)] flex items-center justify-center px-4 sm:px-8 py-16">
    {render_particle_canvas(mode="hero", revealed=False, canvas_id="hero-particle-canvas", extra_class="absolute inset-0 w-full h-full")}
    <div class="relative z-10 max-w-3xl mx-auto text-center space-y-7">
      <div data-hero-reveal data-reveal-delay="0" class="inline-flex items-center gap-2.5 text-[19px] font-medium tracking-[-0.02em] text-iceText transition-all duration-700 opacity-0 translate-y-2">
        {render_logo_mark("hero", "w-7 h-7")}
        <span>PromptSafe</span>
      </div>
      <h1 aria-label="Pre-execution safety for AI coding agents" class="text-4xl sm:text-5xl md:text-[60px] font-medium tracking-[-0.035em] leading-[1.08] text-[#111318] min-h-[2.25em]">
        <span aria-hidden="true" id="hero-typewriter-target"></span>
      </h1>
      <div data-hero-reveal data-reveal-delay="100" class="flex flex-wrap items-center justify-center gap-3 pt-1 transition-all duration-700 delay-100 opacity-0 translate-y-3 pointer-events-none">
        <a href="/approvals" class="btn-outline px-6 py-3 text-sm">Open Approvals</a>
        <button type="button" data-scroll-simulator class="btn-solid px-6 py-3 text-sm inline-flex items-center gap-2">
          <span>Run Command Simulator</span>
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 5v14M5 12l7 7 7-7" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
      </div>
      <div data-hero-reveal data-reveal-delay="200" class="pt-2 flex justify-center transition-all duration-700 delay-200 opacity-0 translate-y-3 pointer-events-none">
        <button type="button" data-scroll-simulator class="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-[#F8F9FA]/95 border border-[#E8EAED] hover:border-[#DADCE0] text-xs sm:text-[13px] text-iceMuted transition-all shadow-sm">
          <span class="inline-flex items-center gap-1.5 font-medium text-iceText">
            <span class="w-2 h-2 rounded-full bg-[#2563EB]"></span>
            <span>Antigravity</span><span class="text-iceMuted">&middot;</span>
            <span>Cursor</span><span class="text-iceMuted">&middot;</span>
            <span>Claude Code</span>
          </span>
          <span class="hidden sm:inline text-iceMuted">Connect via PromptSafe MCP with offline ML risk checks</span>
          <span class="w-6 h-6 rounded-full bg-white border border-[#E8EAED] flex items-center justify-center text-iceText">&rarr;</span>
        </button>
      </div>
    </div>
  </section>

  <div class="max-w-6xl mx-auto px-4 sm:px-8 pb-16 space-y-14">
    {render_feature_showcase_cards()}
    <section id="simulator" class="midnight-card rounded-3xl p-5 sm:p-8">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        <div class="lg:col-span-7 min-w-0 space-y-5">
          <div class="space-y-1.5">
            <h2 class="text-xl sm:text-2xl font-semibold tracking-[-0.025em] text-iceText">SQL &amp; Shell Command Simulator</h2>
            <p class="text-xs sm:text-sm text-iceMuted leading-relaxed">
              In live use, actions arrive automatically from your IDE through PromptSafe MCP.
              Test any SQL or shell command below to preview Policy Rules, ML Risk Scoring, and
              Sandbox Dry-Run decisions.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-4">
            <div class="space-y-1.5">
              <label class="block text-[11px] font-medium text-iceMuted">Simulated Source Agent</label>
              <div class="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-midnightPanel border border-midnightBorder">
                {agent_buttons}
              </div>
            </div>
            <div class="space-y-1.5">
              <label class="block text-[11px] font-medium text-iceMuted">Command Type</label>
              <div class="inline-flex items-center gap-1 p-1 rounded-full bg-midnightPanel border border-midnightBorder">
                <button type="button" data-action-type-btn="sql" class="px-3.5 py-1.5 rounded-full text-xs font-mono uppercase transition-all bg-white text-iceText shadow-sm border border-midnightBorder">sql</button>
                <button type="button" data-action-type-btn="shell" class="px-3.5 py-1.5 rounded-full text-xs font-mono uppercase transition-all text-iceMuted hover:text-iceText border border-transparent">shell</button>
              </div>
            </div>
          </div>
          <div class="space-y-2.5">
            <textarea
              id="simulator-command"
              rows="3"
              placeholder="Paste a SQL statement to evaluate (e.g., DELETE FROM users WHERE active = false;)"
              class="w-full rounded-2xl bg-midnightPanel border border-midnightBorder focus:border-iceCyan focus:bg-white focus:outline-none px-4 py-3 font-mono text-xs sm:text-sm text-iceText placeholder:text-iceMuted/60 resize-none transition-colors"
            ></textarea>
            <div class="flex flex-wrap items-center gap-2 text-[11px]">
              <span class="text-iceMuted">Test cases:</span>
              {preset_buttons}
            </div>
          </div>
          <div class="pt-1 flex flex-wrap items-center gap-3">
            <button type="button" id="simulator-run-btn" class="btn-solid px-5 py-2.5 text-xs sm:text-sm flex items-center gap-2">
              <span>Run Safety Check</span>
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <path d="M5 12h14M12 5l7 7-7 7" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
            <span class="text-[11px] text-iceMuted">Checks Policy Rules, ML Risk Classifier &amp; Sandbox Dry-Run</span>
          </div>
          <div id="simulator-pipeline" class="hidden rounded-2xl bg-midnightPanel border border-midnightBorder p-4 space-y-3">
            <div class="flex items-center justify-between text-xs">
              <span id="pipeline-status-text" class="font-medium text-iceText"></span>
              <span class="font-mono text-[11px] text-iceCyan">PIPELINE</span>
            </div>
            <div class="grid grid-cols-3 gap-2 text-[11px]">
              <div data-pipeline-step="0" class="px-2.5 py-1.5 rounded-full text-center transition-all bg-white border border-midnightBorder text-iceMuted">1. Policy &amp; ML</div>
              <div data-pipeline-step="1" class="px-2.5 py-1.5 rounded-full text-center transition-all bg-white border border-midnightBorder text-iceMuted">2. Sandbox Dry-Run</div>
              <div data-pipeline-step="2" class="px-2.5 py-1.5 rounded-full text-center transition-all bg-white border border-midnightBorder text-iceMuted">3. Decision</div>
            </div>
          </div>
          <div id="simulator-outcome" class="hidden rounded-2xl bg-midnightPanel border border-midnightBorder p-4 space-y-2.5"></div>
        </div>
        <div class="lg:col-span-5 min-w-0 rounded-2xl bg-midnightPanel border border-midnightBorder p-5 space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-semibold text-iceText">MCP IDE Connection</h3>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-midnightBorder font-mono text-[10px] text-iceCyan">
              <span class="w-1.5 h-1.5 rounded-full bg-iceCyan"></span>READY
            </span>
          </div>
          <p class="text-xs text-iceMuted leading-relaxed">
            Connect Antigravity, Cursor, or Claude Code to PromptSafe by adding this MCP server
            entry. Agents never get direct DB or terminal credentials.
          </p>
          <pre class="p-3.5 rounded-xl bg-white border border-midnightBorder font-mono text-[11px] text-iceText overflow-x-auto leading-relaxed"><code id="mcp-config-snippet">{escape(vm['mcp_config'])}</code></pre>
          <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button type="button" id="copy-mcp-config-btn" class="btn-outline px-4 py-2 text-xs">Copy MCP Config</button>
            <a href="/approvals" class="text-xs text-iceText hover:text-iceCyan font-semibold transition-colors">Open Pending Approvals &rarr;</a>
          </div>
        </div>
      </div>
    </section>
  </div>
</div>"""
    return render_page(request, page_key="home", is_home=True, content_html=content)
