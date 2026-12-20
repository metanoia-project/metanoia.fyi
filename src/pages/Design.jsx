import { useEffect, useRef, useState } from 'react';
import { normalize, paint } from '../avatar.js';
import '../design.css';

// Dev-only design page: three candidate directions for the site redesign,
// each rendered with the same palette, type, components and a sample page.

const DIRECTIONS = [
  {
    id: 'a',
    name: 'A · Quiet',
    ru: 'Тишина',
    about:
      'Развитие текущего сайта: чёрный фон, тонкие линии, Helvetica, подписи капсом с разрядкой. Аватар — единственное яркое пятно на странице.',
    colors: [
      ['Фон', '#0A0A0A'],
      ['Панель', '#141414'],
      ['Линия', '#2A2A2A'],
      ['Текст', '#F2F2F2'],
      ['Второстепенный', '#8C8C8C'],
      ['Акцент', '#F5DF4D'],
    ],
  },
  {
    id: 'b',
    name: 'B · Pixel',
    ru: 'Пиксель',
    about:
      'Сайт в одном мире с аватаром: пиксельный шрифт в заголовках, толстые рамки и тени со ступенькой, цвета из палитры фона аватара. У каждого раздела свой цвет.',
    colors: [
      ['Фон', '#0E1626'],
      ['Панель', '#17243B'],
      ['Текст', '#F0EEE9'],
      ['Docs', '#F0EEE9'],
      ['Account', '#F5DF4D'],
      ['Production', '#FF7A59'],
      ['Protocol', '#7FD1B9'],
      ['Тень', '#05080F'],
    ],
  },
  {
    id: 'c',
    name: 'C · Paper',
    ru: 'Бумага',
    about:
      'Светлый сайт как документ протокола: кремовый фон, крупные заголовки с засечками, моноширинные цифры и адреса. Спокойно читается, хорошо подходит для Docs и голосований.',
    colors: [
      ['Фон', '#F0EEE9'],
      ['Панель', '#FAF8F4'],
      ['Линия', '#D8D3C8'],
      ['Текст', '#141414'],
      ['Второстепенный', '#66625C'],
      ['Акцент', '#BB2649'],
    ],
  },
];

const SECTIONS = ['Docs', 'Account', 'Production', 'Protocol'];
const SUBPAGES = ['Projects', 'Tasks', 'Marketplace', 'Shipping'];

const PROJECTS = [
  { title: 'Hoodie run #1', stage: 'Funding', raised: 62, members: 14 },
  { title: 'Logo tee, black', stage: 'In production', raised: 100, members: 31 },
  { title: 'Yo-yo, limited', stage: 'Draft', raised: 8, members: 3 },
];

function Avatar() {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) paint(ref.current, normalize({})).catch(() => {});
  }, []);
  return <canvas ref={ref} className="ds-avatar" width="512" height="512" />;
}

function Block({ title, children }) {
  return (
    <section className="ds-block">
      <h2 className="ds-block-title">{title}</h2>
      {children}
    </section>
  );
}

function Palette({ colors }) {
  return (
    <div className="ds-palette">
      {colors.map(([name, hex]) => (
        <div key={name} className="ds-swatch">
          <span className="ds-swatch-chip" style={{ background: hex }} />
          <span className="ds-swatch-name">{name}</span>
          <span className="ds-swatch-hex">{hex}</span>
        </div>
      ))}
    </div>
  );
}

function Type() {
  return (
    <div className="ds-type">
      <p className="ds-label">Label · Production</p>
      <h1 className="ds-h1">Make things together</h1>
      <h3 className="ds-h2">Hoodie run #1</h3>
      <p className="ds-body">
        Members fund a batch, a maker produces it, and the protocol pays everyone who helped. Every
        decision is a public vote.
      </p>
      <p className="ds-num">0x3f2a…91c4 · 1 240 USDC · 62%</p>
    </div>
  );
}

function Components() {
  return (
    <div className="ds-components">
      <div className="ds-row">
        <button type="button" className="ds-btn ds-btn-primary">Join project</button>
        <button type="button" className="ds-btn">Discuss</button>
        <button type="button" className="ds-btn" disabled>
          Closed
        </button>
      </div>
      <div className="ds-row">
        <input className="ds-input" placeholder="Your name" />
      </div>
      <div className="ds-row">
        <span className="ds-badge">Draft</span>
        <span className="ds-badge ds-badge-live">Voting</span>
        <span className="ds-badge ds-badge-done">Done</span>
      </div>
      <div className="ds-vote">
        <div className="ds-vote-head">
          <span>Proposal #12 · Pick the hoodie color</span>
          <span className="ds-num">3 days left</span>
        </div>
        <div className="ds-bar">
          <span style={{ width: '68%' }} />
        </div>
        <div className="ds-vote-foot ds-num">
          <span>Yes 68%</span>
          <span>No 32%</span>
        </div>
      </div>
    </div>
  );
}

function Nav({ active = 'Production', sub = 'Projects' }) {
  return (
    <header className="ds-nav-wrap">
      <span className="ds-logo">Μετάνοια</span>
      <nav className="ds-nav">
        {SECTIONS.map((s) => (
          <a key={s} className={`ds-nav-link ds-sec-${s.toLowerCase()}${s === active ? ' is-on' : ''}`}>
            {s}
          </a>
        ))}
      </nav>
      <nav className="ds-subnav">
        {SUBPAGES.map((p) => (
          <a key={p} className={`ds-subnav-link${p === sub ? ' is-on' : ''}`}>
            {p}
          </a>
        ))}
      </nav>
    </header>
  );
}

function ProjectRow({ p }) {
  return (
    <article className="ds-card">
      <div className="ds-card-head">
        <h3 className="ds-card-title">{p.title}</h3>
        <span className={`ds-badge${p.raised >= 100 ? ' ds-badge-done' : p.raised > 20 ? ' ds-badge-live' : ''}`}>
          {p.stage}
        </span>
      </div>
      <div className="ds-bar">
        <span style={{ width: `${p.raised}%` }} />
      </div>
      <div className="ds-card-foot ds-num">
        <span>{p.raised}% funded</span>
        <span>{p.members} members</span>
      </div>
    </article>
  );
}

function SamplePage() {
  return (
    <div className="ds-page">
      <Nav />
      <div className="ds-page-body">
        <aside className="ds-profile">
          <div className="ds-avatar-frame">
            <Avatar />
          </div>
          <p className="ds-profile-name">timothy.eth</p>
          <p className="ds-label">Maker · 3 projects</p>
          <button type="button" className="ds-btn ds-btn-primary ds-btn-wide">
            New project
          </button>
        </aside>
        <main className="ds-feed">
          <div className="ds-feed-head">
            <h1 className="ds-h1">Projects</h1>
            <button type="button" className="ds-btn">Filter</button>
          </div>
          {PROJECTS.map((p) => (
            <ProjectRow key={p.title} p={p} />
          ))}
        </main>
      </div>
    </div>
  );
}

export default function Design() {
  const [id, setId] = useState(() => {
    const hash = window.location.hash.slice(1);
    return DIRECTIONS.some((d) => d.id === hash) ? hash : 'a';
  });
  const dir = DIRECTIONS.find((d) => d.id === id);

  useEffect(() => {
    window.history.replaceState(null, '', `#${id}`);
  }, [id]);

  return (
    <div className={`ds ds-${id}`}>
      <div className="ds-switch">
        <span className="ds-switch-title">Дизайн Metanoia · черновик</span>
        <div className="ds-switch-tabs">
          {DIRECTIONS.map((d) => (
            <button
              key={d.id}
              type="button"
              className={d.id === id ? 'is-on' : ''}
              onClick={() => setId(d.id)}
            >
              {d.name}
            </button>
          ))}
        </div>
      </div>

      <div className="ds-inner">
        <header className="ds-intro">
          <p className="ds-label">Направление {dir.name.split(' · ')[0]}</p>
          <h1 className="ds-h1">{dir.ru}</h1>
          <p className="ds-body">{dir.about}</p>
        </header>

        <Block title="Страница целиком">
          <SamplePage />
        </Block>

        <div className="ds-grid">
          <Block title="Цвета">
            <Palette colors={dir.colors} />
          </Block>
          <Block title="Шрифты">
            <Type />
          </Block>
        </div>

        <Block title="Элементы">
          <Components />
        </Block>
      </div>
    </div>
  );
}
