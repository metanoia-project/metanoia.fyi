// Whitepaper: the plain-language explanation of Metanoia. Facts come from docs/ and projects-logic (decided 2026-12-11..18).
// Text lives in SECTIONS so it is easy to edit; each item is a paragraph or a list.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { WP_PLAIN, WP_RU } from '../docsRu.js';
import { getLang, setLang } from '../lang.js';
import ProtocolShell from '../ProtocolShell.jsx';
import { DIAGRAMS } from '../whitepaperDiagrams.js';
import { HANDOVER_MEMBERS, PROPOSAL_SUPPORT, VOTE_BASE, VOTE_RATIO } from '../protocol.js';

const COMPARE = [
  ['Traditional brand', 'Metanoia'],
  ['Centralised management', 'Collective management'],
  ['Fixed organisational structure', 'Changeable system of roles'],
  ['Internal production processes', 'Open production tasks'],
  ['Production based on a demand forecast', 'Production on existing demand is possible'],
  ['The buyer acquires the result', 'The buyer can take part in creating it'],
  ['Rules are set by the owners', 'Rules can be changed by participants'],
];

const SECTIONS = [
  {
    id: 'idea',
    title: 'The idea',
    body: [
      'Metanoia is an invitation to move from interpreting reality to taking part in it.',
      'This project is an experiment in the development of a brand where ownership and decisions are passed to the participants of the protocol. A classic brand offers a ready product that is the result of work done by teams behind closed doors. Metanoia starts from the hypothesis that people are capable of enough self-organisation to build a brand where every participant can influence its direction, development, recognition and success simply by taking part.',
      { table: 'compare' },
      'A conventional brand is an organisation through which things are created. Metanoia is a protocol through which people organise themselves to create things.',
      'These are two idealised models. Conventional brands can also use open production, and at the first stage Metanoia keeps the founder’s centralised management. The right column shows the target architecture, not the current state of the project.',
    ],
  },
  {
    id: 'participation',
    title: 'Participation and creation',
    body: [
      'Metanoia exists through the actions of its participants. Each participant decides the nature and degree of their own participation in developing the network.',
      'To coordinate these actions, the protocol has roles. A role does not define a person’s position in the community. It defines the kind of activity they can carry out.',
      { h: 'Roles' },
      'At the initial stage the protocol has the following roles:',
      [
        'Designer: design, technical drawings (CAD) and packaging.',
        'Manufacturer: making physical samples, serial production and shipping of objects. The manufacturer sets the cost of making one unit and the minimum size of a production batch.',
        'Pro Player: testing physical objects. Three players take part in testing a yo-yo.',
        'Editor: photo and video materials.',
        'Coder: digital tools and technological infrastructure.',
        'Visionary: ideas, concepts and possible directions of development.',
      ],
      { svg: 'roles' },
      'For Coder and Visionary there are no separate tasks in the production process yet.',
      'Not every activity needs a special role. For example, trying on and testing clothing can be open to any participant of the network.',
      'Roles do not form a hierarchy. One person can combine several roles and take part in different processes.',
      'Separately from functional roles there is the status of Member: a member of the community who has met the conditions of membership and received the right to take part in governing the protocol.',
      'The list of roles is not final. As Metanoia develops, participants can start new roles by making proposals and deciding collectively. The structure of the network is determined not only by its initial architecture but also by the needs that arise while it exists.',
      { h: 'Prototyping' },
      'Every physical object begins with an idea. In Metanoia any participant can start the process of realising it by creating a project.',
      'The first stage is prototyping: developing a single object. The idea step by step takes the form of a design, a technical drawing, a physical sample and finally an object that can be tested and approved. Depending on the object, people with different roles can take part.',
      { svg: 'prototype' },
      'The process is split into separate tasks. Each task has a description, a price, a deadline and acceptance conditions.',
      'A participant with the matching role can take on a task by putting down a stake of 10% of its price. If the work is done on time and accepted, the participant is paid and the stake is returned. If the deadline is missed, the stake goes to the treasury, subject to the rules on exceptions and dispute resolution.',
      'The aim of this mechanism is to connect freedom with responsibility. A participant is free to choose their action, but by taking on a task they take on obligations to others.',
      { h: 'Production' },
      'Once the prototype is approved, it can be reproduced in series. The manufacturer sets the cost of one unit and the minimum number of units needed to start production.',
      'A production batch can be funded in two ways. The author of the project can fund the whole batch alone. Alternatively, participants of the network can fund production together through pre-orders. In that case production is the result of an existing request, not a guess about future demand.',
      { svg: 'funding' },
      'If the minimum funding is not reached by the deadline, production does not start and the money is returned to the participants. The prototype keeps existing as an object in its own right.',
      'Not every idea has to become a product. Not every object has to be reproduced. Production is a possibility, not a necessity.',
    ],
  },
  {
    id: 'units',
    title: 'Things as tokens',
    body: [
      'Every unit made is an NFT, a claim on a real item. Prototype samples get tokens too. The owner can keep the item, claim it, or resell the token on the Market or anywhere else.',
      'Some tokens are purely digital, for example avatar items. Others are claims on physical things.',
    ],
  },
  {
    id: 'money',
    title: 'Money',
    body: [
      'Everything is paid in USDC on Base, a cheap and fast network.',
      [
        'The author of a prototype keeps the design and receives 10% of every unit sold from it, forever.',
        'The author of a crowd run pays 20% of the run and receives 20% of the units.',
        'Production is paid 30% at the start and 70% after the goods are received.',
        'Every sale pays 1% to the treasury.',
      ],
      'The treasury also receives the surplus of runs and lost stakes. It belongs to all members and can pay grants for new prototypes.',
      { svg: 'continuity' },
    ],
  },
  {
    id: 'governance',
    title: 'Who decides',
    body: [
      `Members decide by vote. To vote you need a passport and ${VOTE_BASE} USDC spent in Metanoia. The more you spend, the more votes you have, but each next vote costs ${VOTE_RATIO} times more than the previous one, so nobody can buy control.`,
      `A proposal needs ${PROPOSAL_SUPPORT} people to start: the author and 3 supporters. It then goes to a 7-day vote.`,
      `Until there are ${HANDOVER_MEMBERS} members, the founder decides and spends the treasury. After that, power moves to member voting.`,
    ],
  },
  {
    id: 'market',
    title: 'Market and shipping',
    body: [
      'Units that were not preordered, units kept by authors and used items are sold on the Market. A used item is checked before it appears. Shipping is calculated for the buyer’s country.',
    ],
  },
  {
    id: 'limits',
    title: 'No limits',
    body: [
      'A yo-yo is only the starting point. The same rules fit any product and any maker, so the brand has no boundary except what its members choose to build.',
    ],
  },
  {
    id: 'honest',
    title: 'Honestly',
    body: [
      'Metanoia is an experiment. The question is whether a brand built this way can grow in depth, or whether it becomes the same cycle of production in a more convenient form. I am testing it with one thing first, until the project launches.',
      'Some details are still open, for example who is the legal seller of goods and how shipping will work in each country. They are listed in the open questions on GitHub.',
    ],
  },
];

export default function Whitepaper() {
  const [lang, setL] = useState(getLang());
  const [plain, setPlain] = useState(false);
  const ru = lang === 'ru';
  const doc = plain ? WP_PLAIN : ru ? WP_RU : null;
  const sections = doc ? doc.sections : SECTIONS;
  const compare = doc ? doc.compare : COMPARE;
  const pick = (l, k) => {
    setLang(l);
    setL(l);
    setPlain(k);
  };
  const mode = plain ? 'plain' : lang;
  const switcher = (
    <span style={{ display: 'inline-flex', gap: 6 }}>
      {[
        ['en', 'EN', () => pick('en', false)],
        ['ru', 'RU', () => pick('ru', false)],
        ['plain', 'Просто', () => pick('ru', true)],
      ].map(([id, label, on]) => (
        <button key={id} type="button" className="pr-btn" aria-pressed={mode === id} style={mode === id ? { opacity: 1, fontWeight: 700 } : { opacity: 0.55 }} onClick={on}>
          {label}
        </button>
      ))}
    </span>
  );
  return (
    <ProtocolShell title="Whitepaper" lead={doc ? doc.lead : 'What Metanoia is and how it works, in plain words.'} action={switcher}>
      <nav className="pr-toc" aria-label="Contents">
        {sections.map((s, i) => (
          <a key={s.id} href={`#${s.id}`}>
            {i + 1}. {s.title}
          </a>
        ))}
      </nav>
      <article className="pr-text pr-doc">
        {sections.map((s, i) => (
          <section key={s.id} id={s.id}>
            <h2 className="pr-h2">
              {i + 1}. {s.title}
            </h2>
            {s.body.map((b, k) =>
              b && b.svg ? (
                <figure key={k} className={`pr-fig pr-fig-${b.svg}`} dangerouslySetInnerHTML={{ __html: DIAGRAMS[b.svg] }} />
              ) : b && b.table ? (
                <table key={k} className="pr-table pr-compare">
                  <thead>
                    <tr>
                      {(b.table === 'compare' ? compare : b.table)[0].map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(b.table === 'compare' ? compare : b.table).slice(1).map((row) => (
                      <tr key={row[0]}>
                        {row.map((c) => (
                          <td key={c}>{c}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : b && b.h ? (
                <h3 key={k} className="pr-h3">
                  {b.h}
                </h3>
              ) : Array.isArray(b) ? (
                <ul key={k}>
                  {b.map((li) => (
                    <li key={li}>{li}</li>
                  ))}
                </ul>
              ) : (
                <p key={k}>{b}</p>
              ),
            )}
          </section>
        ))}
        <p>
          {doc ? doc.more : 'How decisions work in practice: '}
          <Link to="/protocol">Protocol</Link>.
        </p>
      </article>
    </ProtocolShell>
  );
}
