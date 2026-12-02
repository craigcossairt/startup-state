/* global React */
const { useState } = React;

function Header() {
  return (
    <header className="m-header">
      <a href="#" className="m-header__logo">
        <img src="../../assets/logos/official/horiz-color.png" alt="Startup State" />
      </a>
      <nav className="m-header__nav">
        <a href="#start">Start a Business</a>
        <a href="#grow">Grow</a>
        <a href="#resources">Resources</a>
        <a href="#about">About</a>
      </nav>
      <a href="#cta" className="btn btn-primary btn-sm">Get started</a>
    </header>
  );
}

function Hero() {
  return (
    <section className="m-hero">
      <div className="m-hero__photo" />
      <div className="m-hero__scrim" />
      <div className="m-hero__inner">
        <span className="eyebrow eyebrow-green">A UTAH INITIATIVE</span>
        <h1 className="m-hero__title">START SOMETHING<br/>HERE.</h1>
        <p className="m-hero__lede">
          Utah is ranked the <strong>#1</strong> state to start a business. From
          your first idea to your first hire, we'll meet you where you are.
        </p>
        <div className="m-hero__cta">
          <a href="#" className="btn btn-primary">Start a business</a>
          <a href="#" className="btn btn-ghost-light">How it works ›</a>
        </div>
      </div>
    </section>
  );
}

function RankedRow() {
  return (
    <section className="m-ranked">
      <div className="m-ranked__num">#1</div>
      <div className="m-ranked__copy">
        <div className="eyebrow">Ranked</div>
        <p className="lede">
          For seven years running, Utah is the best state in America to start a
          business — small, scrappy, or somewhere in between.
        </p>
      </div>
    </section>
  );
}

function Hex({ color, children }) {
  return (
    <div className="hex-tile" style={{ background: color }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"
           strokeLinecap="round" strokeLinejoin="round">{children}</svg>
    </div>
  );
}

function ResourceGrid() {
  return (
    <section className="m-grid">
      <header className="m-grid__head">
        <span className="eyebrow">What we offer</span>
        <h2 className="h2">Tools for every stage of your business journey.</h2>
      </header>
      <div className="m-grid__items">
        <article className="m-feature">
          <Hex color="var(--c-vibrant-green)">
            <path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="10"/>
          </Hex>
          <h3 className="h3">Validate your idea</h3>
          <p>Workbooks, market-research templates, and customer-discovery
            playbooks to pressure-test your concept.</p>
          <a href="#" className="link">Find resources ›</a>
        </article>
        <article className="m-feature">
          <Hex color="var(--c-orange)">
            <rect x="2" y="6" width="20" height="12" rx="2"/>
            <circle cx="12" cy="12" r="2"/>
          </Hex>
          <h3 className="h3">Find funding</h3>
          <p>State grants, microloans, and a directory of Utah-based investors
            ready to back local entrepreneurs.</p>
          <a href="#" className="link">Explore programs ›</a>
        </article>
        <article className="m-feature">
          <Hex color="var(--c-purple)">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </Hex>
          <h3 className="h3">Connect with mentors</h3>
          <p>1:1 office hours with experienced operators across every Utah
            county. Free, friendly, and fluent in red tape.</p>
          <a href="#" className="link">Book a session ›</a>
        </article>
      </div>
    </section>
  );
}

const STEPS = [
  { n: '1', title: 'Find your big idea', desc: 'How do you want to change the world?', color: 'var(--c-vibrant-green)' },
  { n: '2', title: 'Build business skills', desc: 'Explore the critical skills any founder needs.', color: 'var(--c-bright-green)', dark: true },
  { n: '3', title: 'Customer validation', desc: 'Talk to real people, get real feedback.', color: 'var(--c-purple)' },
  { n: '4', title: 'Build your product', desc: 'From prototype to first paying customer.', color: 'var(--c-orange)' },
  { n: '5', title: 'Find funding', desc: 'Grants, loans, and Utah-grown investors.', color: 'var(--c-bright-blue)' },
  { n: '6', title: 'Launch & grow', desc: 'Hire your first team and scale up.', color: 'var(--c-yellow)', dark: true },
];

function JourneySteps() {
  return (
    <section className="m-journey">
      <div className="m-journey__topo" />
      <div className="m-journey__inner">
        <header className="m-journey__head">
          <span className="eyebrow eyebrow-green">Your business journey</span>
          <h2 className="h2" style={{color:'#fff'}}>Six stages. We're with you for all of them.</h2>
        </header>
        <div className="m-journey__grid">
          {STEPS.map(s => (
            <article key={s.n} className="step-card"
                     style={{background: s.color, color: s.dark ? '#0A192E' : '#fff'}}>
              <span className="step-card__num">STEP {s.n}</span>
              <h3 className="step-card__title">{s.title.toUpperCase()}</h3>
              <p className="step-card__desc">{s.desc}</p>
              <span className="step-card__cta"
                    style={{background: s.dark ? '#0A192E' : '#fff', color: s.dark ? '#fff' : '#0A192E'}}>
                Learn more
              </span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTABanner() {
  return (
    <section className="m-cta">
      <h2 className="h1" style={{color:'#0A192E'}}>Ready to start something?</h2>
      <p className="lede" style={{color:'#0A192E', maxWidth: 580}}>
        Tell us a little about your idea — we'll point you to the right
        resources, mentors, and funding programs.
      </p>
      <div style={{display:'flex', gap: 12, marginTop: 8}}>
        <a href="#" className="btn btn-dark">Begin intake</a>
        <a href="#" className="btn btn-ghost">Talk to a person ›</a>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="m-footer">
      <div className="m-footer__topo" />
      <div className="m-footer__inner">
        <div className="m-footer__brand">
          <img src="../../assets/logos/official/stacked-reverse.png" alt="Startup State" />
          <p className="footer-bio">
            Startup State is operated by the Utah Governor's Office of Economic
            Opportunity. We help every Utahn start, run, and grow a business.
          </p>
        </div>
        <div className="m-footer__cols">
          <div>
            <span className="eyebrow eyebrow-green">Get started</span>
            <a href="#">Start a business</a>
            <a href="#">Find funding</a>
            <a href="#">Resource library</a>
          </div>
          <div>
            <span className="eyebrow eyebrow-green">Programs</span>
            <a href="#">Mentor network</a>
            <a href="#">Rural initiative</a>
            <a href="#">Veteran founders</a>
          </div>
          <div>
            <span className="eyebrow eyebrow-green">About</span>
            <a href="#">Our mission</a>
            <a href="#">Newsroom</a>
            <a href="#">Contact</a>
          </div>
        </div>
      </div>
      <div className="m-footer__legal">
        <span>© 2026 State of Utah · Governor's Office of Economic Opportunity</span>
        <span>startup.utah.gov</span>
      </div>
    </footer>
  );
}

function App() {
  return (
    <div className="m-app">
      <Header />
      <Hero />
      <RankedRow />
      <ResourceGrid />
      <JourneySteps />
      <CTABanner />
      <Footer />
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
