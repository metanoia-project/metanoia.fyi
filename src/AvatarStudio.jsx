import { useEffect, useRef, useState } from 'react';
import {
  GROUPS,
  PALETTES,
  applyColor,
  applyPick,
  colorOf,
  optionsFor,
  paint,
  paletteFor,
  selectedOf,
  bottomsRequired,
} from './avatar.js';

function Swatches({ colors, value, onPick }) {
  if (!colors?.length) return null;
  return (
    <div className="avatar-swatches">
      {colors.map((hex) => (
        <button
          key={hex}
          type="button"
          className={value === hex ? 'avatar-swatch is-on' : 'avatar-swatch'}
          style={{ background: hex }}
          aria-label={hex}
          onClick={() => onPick(hex)}
        />
      ))}
    </div>
  );
}

// Groups that only pick a colour (no options to choose from).
const COLOR_ONLY = new Set(['bg', 'skin', 'glassesFrame', 'glassesLens', 'print']);

function summaryOf(group, options, selected) {
  if (COLOR_ONLY.has(group.id)) {
    return '';
  }
  if (!selected) return '—';
  return options.find((option) => option.id === selected)?.name || selected;
}

function visibleGroups(traits) {
  return GROUPS.flatMap((group) => {
    const options = optionsFor(group, traits);
    if (group.optional && options.length === 0 && group.id !== 'bg') return [];
    if ((group.id === 'glassesFrame' || group.id === 'glassesLens') && !traits.glasses) return [];
    if (group.id === 'print' && !colorOf(group, traits)) return [];
    const selected = selectedOf(group, traits);
    const color = colorOf(group, traits);
    const palette = paletteFor(group, traits);
    const showSelect =
      !COLOR_ONLY.has(group.id) &&
      (options.length > 0 || group.optional);
    const showColor =
      Boolean(palette) &&
      (COLOR_ONLY.has(group.id) || (selected && color));
    return [
      {
        group,
        options,
        selected,
        color,
        palette,
        showSelect,
        showColor,
        summary: summaryOf(group, options, selected),
        on: Boolean(selected || !group.optional || group.id === 'bg' || group.id === 'skin'),
      },
    ];
  });
}

function GroupControls({ row, traits, setTraits }) {
  const { group, options, selected, color, palette, showSelect, showColor } = row;
  return (
    <>
      {showSelect ? (
        <div className="avatar-chips">
          {group.optional && group.id !== 'topsStyle' && group.id !== 'shave' && !(group.id === 'pants' && bottomsRequired(traits)) ? (
            <button
              type="button"
              className={!selected ? 'is-on' : ''}
              onClick={() => setTraits((prev) => applyPick(prev, group.id, null))}
            >
              —
            </button>
          ) : null}
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              className={selected === option.id ? 'is-on' : ''}
              onClick={() => setTraits((prev) => applyPick(prev, group.id, option.id))}
            >
              {option.name}
            </button>
          ))}
        </div>
      ) : null}
      {showColor ? (
        <Swatches
          colors={PALETTES[palette]}
          value={color}
          onPick={(hex) => setTraits((prev) => applyColor(prev, group.id, hex))}
        />
      ) : null}
    </>
  );
}

const CHANCE = { beard: 0.35, mustache: 0.3, glasses: 0.35, cig: 0.1, socks: 0.4, hair: 0.92, tops: 0.95, pants: 0.95, shoes: 0.9, string: 1, yoyo: 1 };
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

// A random look: every group gets a random option (optional ones are sometimes left off) and colour.
function randomLook(start) {
  let t = start;
  for (const group of GROUPS) {
    if ((group.id === 'glassesFrame' || group.id === 'glassesLens') && !t.glasses) continue;
    if (group.id === 'print' && !colorOf(group, t)) continue;
    const options = COLOR_ONLY.has(group.id) ? [] : optionsFor(group, t);
    if (options.length) {
      const keep = !group.optional || group.id === 'topsStyle' || group.id === 'shave' || Math.random() < (CHANCE[group.id] ?? 0.8);
      t = applyPick(t, group.id, keep ? pickOne(options).id : null);
    }
    const palette = paletteFor(group, t);
    const colorable = COLOR_ONLY.has(group.id) || colorOf(group, t);
    if (palette && colorable && PALETTES[palette]) t = applyColor(t, group.id, pickOne(PALETTES[palette]));
  }
  return t;
}

export default function AvatarStudio({ traits, setTraits, error }) {
  const canvasRef = useRef(null);
  const [openId, setOpenId] = useState('bg');
  const rows = visibleGroups(traits);

  useEffect(() => {
    if (canvasRef.current) paint(canvasRef.current, traits).catch(() => {});
  }, [traits]);

  return (
    <div className="avatar-stage">
      <div className="avatar-view">
        <canvas ref={canvasRef} className="avatar-canvas" width="512" height="512" />
        <button type="button" className="avatar-random" onClick={() => setTraits((prev) => randomLook(prev))}>
          Random
        </button>
      </div>
      <div className="avatar-menu">
        <div className="avatar-layers">
          {rows.map((row) => {
            const open = openId === row.group.id;
            return (
              <section
                key={row.group.id}
                className={`${row.on ? 'avatar-group' : 'avatar-group is-off'}${open ? ' is-open' : ''}`}
              >
                <button
                  type="button"
                  className="avatar-group-head"
                  aria-expanded={open}
                  onClick={() => setOpenId(open ? null : row.group.id)}
                >
                  <span className="avatar-row-name">{row.group.name}</span>
                  <span className="avatar-group-now">
                    {row.color && !open ? (
                      <i className="avatar-group-dot" style={{ background: row.color }} />
                    ) : null}
                    {row.summary ? <span>{row.summary}</span> : null}
                  </span>
                </button>
                <div className="avatar-group-body" inert={!open}>
                  <div className="avatar-group-body-inner">
                    <GroupControls row={row} traits={traits} setTraits={setTraits} />
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </div>
      {error ? <p className="soon">{error}</p> : null}
    </div>
  );
}
