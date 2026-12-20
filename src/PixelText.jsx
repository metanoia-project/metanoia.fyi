import { pixelLine } from './pixelFont.js';

// A short label drawn in the site's 5x7 pixel font as crisp squares.
export default function PixelText({ text, cell = 4, className }) {
  const { cells, width, height } = pixelLine([text], cell, '');
  return (
    <svg
      className={className}
      width={width}
      height={height}
      viewBox={`${-width / 2} ${-height / 2} ${width} ${height}`}
      role="img"
      aria-label={text}
      shapeRendering="crispEdges"
    >
      {cells.map((c, i) => (
        <rect key={i} x={c.x - cell / 2} y={c.y - cell / 2} width={cell} height={cell} fill="currentColor" />
      ))}
    </svg>
  );
}
