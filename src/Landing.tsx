import { ArrowDown, ArrowRight, AudioLines, BriefcaseBusiness, ChartNoAxesColumnIncreasing, CirclePlay, GraduationCap, Coins, Mic, Sparkles, UsersRound, SlidersHorizontal, School, Zap } from 'lucide-react';

export const interviewTypes = [
  { title: 'College Club Interview', description: 'Prepare for student clubs, committees, and leadership selections.', icon: UsersRound, color: 'peach' },
  { title: 'Internship Interview', description: 'Talk about your projects, skills, and potential.', icon: GraduationCap, color: 'mint' },
  { title: 'Job Interview', description: 'Practice for full-time roles and placement interviews.', icon: BriefcaseBusiness, color: 'purple' },
  { title: 'College Admission Interview', description: 'Explain your academic interests and why a program suits you.', icon: School, color: 'mint' },
  { title: 'Custom Interview', description: 'Set up practice for an opportunity of your choice.', icon: SlidersHorizontal, color: 'purple' },
];

export function Brand() {
  return <span className="brand"><span className="brand-icon"><AudioLines size={19} strokeWidth={2.4} /></span> PrepRoom<span className="brand-accent"> AI</span></span>;
}

export function Landing({ start, demo, account }: { start: (type?: string) => void; demo: () => void; account?: { label: string; open: () => void } }) {
  return <>
    <header className="site-header">
      <div className="container nav-inner">
        <a className="brand-link" href="#home" aria-label="PrepRoom AI home"><Brand /></a>
        <nav aria-label="Main navigation"><a href="#how-it-works">How it works</a><a href="#interview-types">Interview types</a></nav>
        <div className="landing-actions">
          {account && <button className="button secondary nav-cta" onClick={account.open}>{account.label}</button>}
          <button className="button primary nav-cta" onClick={() => start()}>Start Practice <ArrowRight size={16} /></button>
        </div>
      </div>
    </header>
    <main>
      <section className="hero" id="home">
        <div className="hero-scene" aria-hidden="true">
          <svg className="hero-studio" viewBox="0 0 1536 1024" focusable="false">
            <defs>
              <radialGradient id="hero-lamp-feather">
                <stop offset=".76" stopColor="white" />
                <stop offset="1" stopColor="white" stopOpacity="0" />
              </radialGradient>
              <mask id="hero-lamp-mask" maskUnits="userSpaceOnUse" x="900" y="0" width="430" height="215">
                <ellipse cx="1120" cy="65" rx="190" ry="142" fill="url(#hero-lamp-feather)" />
              </mask>
            </defs>
            <image id="hero-studio-image" href="/editorial-studio.webp" width="1536" height="1024" />
            <g className="hero-lamp" mask="url(#hero-lamp-mask)">
              <use className="hero-lamp-motion" href="#hero-studio-image" />
            </g>
          </svg>
        </div>
        <div className="container hero-grid">
          <div className="hero-content">
            <span className="pill hero-pill"><Sparkles size={14} strokeWidth={2.2} /> AI INTERVIEW PRACTICE</span>
            <h1>Walk into your interview <span>ready.</span></h1>
            <p>Practice for a club, internship, or job with a virtual interviewer. Warm up, answer out loud, and see exactly what to work on.</p>
            <div className="hero-actions">
              <button className="button primary" onClick={() => start()}>Start Practice <ArrowRight size={19} /></button>
              <button className="button secondary" onClick={demo}><CirclePlay size={20} /> Try a demo</button>
            </div>
            <div className="hero-foot"><GraduationCap size={18} /> Built for students and early-career applicants</div>
          </div>
          <div className="hero-art">
            <div className="mock-window">
              <div className="mock-top"><span><span className="mock-icon"><AudioLines size={16} /></span> Interview room</span><span className="live"><i /> PRACTICE MODE</span></div>
              <div className="mock-photo">
                <img src="/maya-editorial.webp" alt="Maya, the virtual interviewer, seated at a desk" fetchPriority="high" />
                <span className="mock-person"><i /> Maya <b>·</b> AI Interviewer</span>
              </div>
              <div className="mock-controls">
                <span className="mock-counter">Question 1 of 3</span>
                <div className="mock-mic" aria-hidden="true"><Mic size={18} /></div>
                <span className="mock-voice"><AudioLines size={17} /> Voice practice</span>
              </div>
            </div>
            <div className="floating-hint"><span><Coins size={20} /></span><div><strong>+1 hint coin</strong><small>PrepRoom Quest</small></div></div>
          </div>
        </div>
      </section>
      <section className="features" id="how-it-works">
        <div className="container">
          <div className="section-heading"><span className="eyebrow">HOW IT WORKS</span><h2>Practice from start to finish</h2></div>
          <div className="card-grid">
            <Feature icon={Zap} color="purple" title="Play PrepRoom Quest">See how your choices play out and earn a hint coin for your interview.</Feature>
            <Feature icon={Mic} color="mint" title="Step into the room">Speak or type your answers and practice thinking through a follow-up.</Feature>
            <Feature icon={ChartNoAxesColumnIncreasing} color="peach" title="Review and retry">See what worked and retry the questions you want to improve.</Feature>
          </div>
          <a href="#interview-types" className="section-link">Explore interview types <ArrowDown size={16} /></a>
        </div>
      </section>
      <section className="type-section" id="interview-types">
        <div className="container">
          <div className="section-heading"><span className="eyebrow">INTERVIEW TYPES</span><h2>What are you practicing for?</h2><p>Choose the opportunity you want to prepare for.</p></div>
          <div className="card-grid">{interviewTypes.map(({ title, description, icon: Icon, color }) => <button className="info-card type-card" key={title} onClick={() => start(title)}><span className={'icon-tile ' + color}><Icon size={23} /></span><h3>{title} <ArrowRight size={18} /></h3><p>{description}</p></button>)}</div>
        </div>
      </section>
    </main>
    <footer className="site-footer"><div className="container"><a className="brand-link" href="#home"><Brand /></a><span>Interview practice for students and job applicants</span></div></footer>
  </>;
}

function Feature({ icon: Icon, title, color, children }: { icon: typeof Mic; title: string; color: string; children: string }) {
  return <article className="info-card"><span className={'icon-tile ' + color}><Icon size={23} /></span><h3>{title}</h3><p>{children}</p></article>;
}
