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

function summaryOf(group, options, selected) {
  if (group.id === 'bg' || group.id === 'skin' || group.id === 'glassesFrame' || group.id === 'glassesLens') {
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
    const selected = selectedOf(group, traits);
    const color = colorOf(group, traits);
    const palette = paletteFor(group, traits);
    const showSelect =
      group.id !== 'skin' &&
      group.id !== 'bg' &&
      group.id !== 'glassesFrame' &&
      group.id !== 'glassesLens' &&
      (options.length > 0 || group.optional);
    const showColor =
      Boolean(palette) &&
      (group.id === 'skin' ||
        group.id === 'bg' ||
        group.id === 'glassesFrame' ||
        group.id === 'glassesLens' ||
        (selected && color));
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

function GroupControls({ row, setTraits }) {
  const { group, options, selected, color, palette, showSelect, showColor } = row;
  return (
    <>
      {showSelect ? (
        <div className="avatar-chips">
          {group.optional && group.id !== 'topsStyle' && group.id !== 'shave' ? (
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

export default function AvatarStudio({ traits, setTraits, error }) {
  const canvasRef = useRef(null);
  const [openId, setOpenId] = useState('bg');
  const rows = visibleGroups(traits);

  useEffect(() => {
    if (canvasRef.current) paint(canvasRef.current, traits).catch(() => {});
  }, [traits]);

  return (
    <div className="avatar-stage">
      <canvas ref={canvasRef} className="avatar-canvas" width="512" height="512" />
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
                    <GroupControls row={row} setTraits={setTraits} />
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
