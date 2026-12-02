/* global React */
const { useState } = React;

const STEPS = [
  { n: 1, key: 'idea',     title: 'Find your big idea',   short: 'Idea',     desc: 'How do you want to change the world?', color: '#00A24C', dark: false },
  { n: 2, key: 'skills',   title: 'Business skills',      short: 'Skills',   desc: 'Explore the critical skills any founder needs.', color: '#13DF81', dark: true },
  { n: 3, key: 'validate', title: 'Customer validation',  short: 'Validate', desc: 'Talk to real people, get real feedback.', color: '#8E32F5', dark: false },
  { n: 4, key: 'build',    title: 'Build your product',   short: 'Build',    desc: 'From prototype to first paying customer.', color: '#FF6840', dark: false },
  { n: 5, key: 'fund',     title: 'Find funding',         short: 'Fund',     desc: 'Grants, loans, and Utah-grown investors.', color: '#0D9DFF', dark: false },
  { n: 6, key: 'launch',   title: 'Launch & grow',        short: 'Launch',   desc: 'Hire your first team and scale up.', color: '#FFAD00', dark: true },
];

const TASKS_BY_STEP = {
  validate: [
    { id: 't1', label: 'Interview 10 potential customers', done: true },
    { id: 't2', label: 'Build a one-page landing test', done: true },
    { id: 't3', label: 'Write down your top three pain points', done: false },
    { id: 't4', label: 'Pre-sell to 3 customers', done: false },
    { id: 't5', label: 'Document validation findings', done: false },
  ],
  idea: [
    { id: 'i1', label: 'Brainstorm 25 ideas', done: true },
    { id: 'i2', label: 'Pick your top 3', done: false },
  ],
  skills:  [{ id: 's1', label: 'Take the founder skills quiz', done: false }],
  build:   [{ id: 'b1', label: 'Sketch your MVP', done: false }],
  fund:    [{ id: 'f1', label: 'Browse state grants', done: false }],
  launch:  [{ id: 'l1', label: 'Draft a hiring plan', done: false }],
};

const RESOURCES = {
  validate: [
    { kind: 'guide', title: 'Customer-discovery interview script',  meta: '8 min read' },
    { kind: 'video', title: 'How to find your first 10 customers',   meta: '12 min · video' },
    { kind: 'tool',  title: 'Validation worksheet (Notion template)', meta: 'Template' },
  ],
};

function Icon({ d, ...p }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d={d}/></svg>;
}

function Sidebar({ activeKey, onNav }) {
  return (
    <aside className="sidebar">
      <div className="sidebar__logo">
        <img src="../../assets/logos/official/horiz-reverse.png" alt="Startup State"/>
      </div>
      <div className="sidebar__user">
        <div className="avatar">SR</div>
        <div>
          <div className="name">Sara Reyes</div>
          <div className="role">Tumbleweed Coffee Co.</div>
        </div>
      </div>
      <div className="sidebar__nav">
        <div className="nav-eyebrow">Workspace</div>
        <div className={"nav-item " + (activeKey==='dashboard'?'active':'')} onClick={()=>onNav('dashboard')}>
          <Icon d="M3 12l9-9 9 9M5 10v10h14V10"/> Dashboard
        </div>
        <div className="nav-item"><Icon d="M9 12l2 2 4-4M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"/> My journey</div>
        <div className="nav-item"><Icon d="M3 6h18M3 12h18M3 18h18"/> Tasks</div>
        <div className="nav-item"><Icon d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/> Mentor chat</div>
        <div className="nav-eyebrow">Resources</div>
        <div className="nav-item"><Icon d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5z"/> Library</div>
        <div className="nav-item"><Icon d="M21 16V8a2 2 0 0 0-2-2h-7l-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z"/> Funding</div>
        <div className="nav-item"><Icon d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"/> Mentors</div>
      </div>
    </aside>
  );
}

function JourneyTracker({ activeKey, doneKeys, onPick }) {
  return (
    <div className="tracker">
      {STEPS.map(s => (
        <div key={s.key}
             className={"tracker__step " + (s.key===activeKey?'active ':'') + (doneKeys.includes(s.key)?'done':'')}
             onClick={()=>onPick(s.key)}>
          <div className="tracker__bullet">{doneKeys.includes(s.key) ? '✓' : s.n}</div>
          <div className="tracker__label">{s.short}</div>
        </div>
      ))}
    </div>
  );
}

function StepCardGrid({ onPick }) {
  return (
    <div className="step-grid">
      {STEPS.map(s => (
        <article key={s.key} className={"step-card " + (s.dark?'dark':'')}
                 style={{ background: s.color, color: s.dark ? '#0A192E' : '#fff' }}
                 onClick={()=>onPick(s.key)}>
          <span className="num">STEP {s.n}</span>
          <div className="title">{s.title.toUpperCase()}</div>
          <div className="desc">{s.desc}</div>
          <span className="cta">Open</span>
        </article>
      ))}
    </div>
  );
}

function Composer() {
  const [val, setVal] = useState('');
  const chips = ['I have an idea', 'I want to validate', 'I need funding', 'Help me hire'];
  return (
    <div className="composer">
      <div className="composer__title">Tell us about your idea.</div>
      <div className="composer__sub">We'll point you to the right resources, mentors, and funding programs in Utah.</div>
      <div className="composer__field">
        <input value={val} onChange={e=>setVal(e.target.value)}
               placeholder="e.g. A mobile coffee cart for the trailheads near Moab…"/>
        <button onClick={()=>setVal('')}>Send</button>
      </div>
      <div className="composer__chips">
        {chips.map(c => <span key={c} className="chip" onClick={()=>setVal(c)}>{c}</span>)}
      </div>
    </div>
  );
}

function TaskList({ stepKey }) {
  const [tasks, setTasks] = useState(TASKS_BY_STEP[stepKey] || []);
  // re-init on step change
  React.useEffect(()=>{ setTasks(TASKS_BY_STEP[stepKey] || []); }, [stepKey]);
  const toggle = id => setTasks(t => t.map(x => x.id===id ? {...x, done: !x.done} : x));
  const done = tasks.filter(t=>t.done).length;
  return (
    <div className="tasks">
      <div className="tasks__head">
        <h3>This step's checklist</h3>
        <span className="count">{done} / {tasks.length} complete</span>
      </div>
      {tasks.map(t => (
        <div key={t.id} className={"task " + (t.done?'done':'')} onClick={()=>toggle(t.id)}>
          <div className="task__check">
            <svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-11"/></svg>
          </div>
          <div className="task__label">{t.label}</div>
        </div>
      ))}
    </div>
  );
}

function ResourcePanel({ stepKey }) {
  const list = RESOURCES[stepKey] || RESOURCES.validate;
  return (
    <>
      <div className="rail-section">
        <h4>Recommended for this step</h4>
        {list.map((r,i) => (
          <div key={i} className="resource">
            <span className={"resource__pill " + r.kind}>{r.kind}</span>
            <div>
              <div className="resource__title">{r.title}</div>
              <div className="resource__meta">{r.meta}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="rail-section">
        <h4>Your progress</h4>
        <div className="metric">
          <span className="metric__big">38%</span>
          <span className="metric__lbl">of your<br/>journey complete</span>
        </div>
      </div>
      <div className="rail-section">
        <h4>Next mentor session</h4>
        <div className="resource">
          <span className="resource__pill">Tue 14:00</span>
          <div>
            <div className="resource__title">Office hours · D. Park</div>
            <div className="resource__meta">Customer discovery · 30 min</div>
          </div>
        </div>
      </div>
    </>
  );
}

function App() {
  const [activeKey, setActiveKey] = useState('validate');
  const doneKeys = ['idea', 'skills'];
  const step = STEPS.find(s => s.key === activeKey);
  return (
    <div className="app-shell">
      <Sidebar activeKey="dashboard" onNav={()=>{}} />
      <div className="main">
        <header className="main__head">
          <div>
            <div className="crumb">My Journey · Step {step.n}</div>
            <h1>{step.title}</h1>
          </div>
          <div style={{display:'flex', gap: 10}}>
            <span style={{font:'700 12px/1 var(--font-sans)', letterSpacing:'.14em', textTransform:'uppercase', color:'var(--fg-muted)', alignSelf:'center'}}>2 of 6 done</span>
            <button style={{font:'700 13px/1 var(--font-sans)', padding:'10px 16px', borderRadius:'999px', border:0, background:'var(--c-vibrant-green)', color:'#fff', cursor:'pointer'}}>Mark step complete</button>
          </div>
        </header>
        <JourneyTracker activeKey={activeKey} doneKeys={doneKeys} onPick={setActiveKey} />
        <div className="main__body">
          <div className="workspace">
            <Composer />
            <StepCardGrid onPick={setActiveKey} />
            <TaskList stepKey={activeKey} />
          </div>
          <aside className="rightrail">
            <ResourcePanel stepKey={activeKey} />
          </aside>
        </div>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
