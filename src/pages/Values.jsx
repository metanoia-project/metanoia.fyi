// Values & Philosophy. The philosophy text is Timothy's own (2026-12-18); the values list is a draft from decided rules.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { VALUES_RU } from '../docsRu.js';
import { getLang, setLang } from '../lang.js';
import ProtocolShell from '../ProtocolShell.jsx';

const PHILOSOPHY = [
  'Metanoia is a Greek word for a change of mind. I take it literally: a move from interpreting reality to taking part in it. A brand is not something to consume, it is something to build together.',
  'When I was a child I often played alone. Some games you play alone, and some you play with others.',
  'There is a joke: how many people does it take to screw in a light bulb? It is only a set-up, and there are many punchlines. In reality, one person is enough to screw in the bulb. But for current to flow through it and for it to light a room, it takes a whole civilisation.',
  'A yo-yo is the same. It is a toy you play with alone. But how it is made and interpreted shows that two, three or thousands of people can play this game. So what is the game itself? Does it exist in a vacuum, can it interact with other games, and how is it represented in a network?',
  'When you play with something that people made for you without involving you, you need a high level of interpretation to explain your role. You are a consumer, and the only way to vote is with a dollar. The brand watches what sells better and adapts by changing the packaging.',
];

const VALUES = [
  ['Participation over consumption', 'Everyone who takes part shapes the brand, simply by taking part.'],
  ['Open by default', 'Rules, money and decisions are public. Nothing important happens behind closed doors.'],
  ['Influence follows contribution', 'Those who give more get a stronger voice, but each next vote costs more, so control cannot be bought.'],
  ['Real things', 'A token is a claim on a real object. I make physical things and do not promise what I cannot deliver.'],
  ['An honest experiment', 'I do not know if this works. I test it in small steps and say openly when something fails.'],
  ['No limits', 'A yo-yo is the starting point, not the boundary.'],
];

export default function Values() {
  const [lang, setL] = useState(getLang());
  const ru = lang === 'ru';
  const philosophy = ru ? VALUES_RU.philosophy : PHILOSOPHY;
  const values = ru ? VALUES_RU.values : VALUES;
  const switcher = (
    <button type="button" className="pr-btn" onClick={() => { const n = ru ? 'en' : 'ru'; setLang(n); setL(n); }}>
      {ru ? 'EN' : 'RU'}
    </button>
  );
  return (
    <ProtocolShell title="Values" lead={ru ? VALUES_RU.lead : 'Why Metanoia exists and what I hold to.'} action={switcher}>
      <article className="pr-text pr-doc">
        <section>
          <h2 className="pr-h2">{ru ? VALUES_RU.philosophyTitle : 'Philosophy'}</h2>
          {philosophy.map((p) => (
            <p key={p.slice(0, 30)}>{p}</p>
          ))}
        </section>
        <section>
          <h2 className="pr-h2">{ru ? VALUES_RU.valuesTitle : 'Values'}</h2>
          <ol>
            {values.map(([name, text]) => (
              <li key={name}>
                <strong>{name}.</strong> {text}
              </li>
            ))}
          </ol>
        </section>
        <p>
          {ru ? VALUES_RU.practice : 'How it works in practice: '}
          <Link to="/docs">Whitepaper</Link> / <Link to="/protocol">Protocol</Link>.
        </p>
      </article>
    </ProtocolShell>
  );
}
