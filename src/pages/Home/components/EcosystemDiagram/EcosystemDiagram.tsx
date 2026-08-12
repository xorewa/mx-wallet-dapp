// "Canopy Landing" Ecosystem section: a branching-lines diagram radiating
// from a central "Dharitri" node out to real ecosystem entities. This is
// genuinely new work for this app -- confirmed via full-repo search that no
// prior "root system"/diagram component exists to reuse, and the Unlock
// screen's own topographic-SVG motif was explicitly tried and dropped, not
// shipped. NOUNCE (a future, unlaunched CEX) is deliberately excluded --
// node list is a plain data array so re-adding it later is a one-line
// change, not a redeploy of markup.
//
// Node positions are computed from a real angle + fixed pixel radius against
// the diagram's actual fixed pixel dimensions (DIAGRAM_W x DIAGRAM_H), not
// eyeballed left/top percentages -- the earlier version used the same
// percentage value for both axes in a non-square container, which distorts
// the radial spacing (a % of a wide width is a very different real distance
// than the same % of a shorter height). The SVG viewBox matches those same
// pixel dimensions exactly, so no preserveAspectRatio stretching is needed
// either -- one consistent coordinate space for both the lines and the
// node boxes.
const DIAGRAM_W = 820;
const DIAGRAM_H = 480;
const CENTER = { x: DIAGRAM_W / 2, y: DIAGRAM_H / 2 };
const RADIUS = 195;

interface EcosystemNode {
  name: string;
  description: string;
  angleDeg: number;
  gold?: boolean;
}

const nodes: EcosystemNode[] = [
  { name: 'DRWA', description: 'RWA tokenization', angleDeg: 240 },
  { name: 'Solum', description: 'Carbon MRV', angleDeg: -60, gold: true },
  { name: 'DugongPay', description: 'Cross-rail payments', angleDeg: 120 },
  { name: 'Ledger', description: 'Hardware signing', angleDeg: 60 }
];

const positionFor = (angleDeg: number) => {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: CENTER.x + RADIUS * Math.cos(rad),
    y: CENTER.y + RADIUS * Math.sin(rad)
  };
};

const toPercent = (x: number, y: number) => ({
  left: (x / DIAGRAM_W) * 100,
  top: (y / DIAGRAM_H) * 100
});

// Quadratic bezier from center to each node, bowing outward slightly for an
// organic "branching root" look rather than straight spokes.
const pathFor = (x: number, y: number) => {
  const midX = (CENTER.x + x) / 2;
  const midY = (CENTER.y + y) / 2;
  const bow = 22;
  const perpX = -(y - CENTER.y);
  const perpY = x - CENTER.x;
  const len = Math.hypot(perpX, perpY) || 1;
  const ctrlX = midX + (perpX / len) * bow;
  const ctrlY = midY + (perpY / len) * bow;
  return `M ${CENTER.x} ${CENTER.y} Q ${ctrlX} ${ctrlY}, ${x} ${y}`;
};

export const EcosystemDiagram = () => {
  return (
    <section id='ecosystem' className='px-6 py-14 sm:px-10'>
      <div className='mx-auto max-w-6xl'>
        <div className='mb-8 text-center'>
          <p className='mb-2 font-canopyMono text-[12.5px] font-semibold uppercase tracking-[0.1em] text-canopy-gold'>
            Ecosystem
          </p>
          <h2 className='text-[26px] font-normal text-canopy-off'>
            Rooted, not orbiting.
          </h2>
        </div>

        {/* Desktop/tablet: branching diagram. Hidden below 960px in favor of
            the stacked list -- absolute-positioned radial layouts don't
            reflow safely at narrow widths. */}
        <div
          className='relative mx-auto hidden min-[960px]:block'
          style={{
            width: DIAGRAM_W,
            height: DIAGRAM_H,
            maxWidth: '100%',
            background:
              'radial-gradient(ellipse 60% 60% at 50% 50%, rgba(62,122,87,0.1), transparent 70%)'
          }}
        >
          <svg
            viewBox={`0 0 ${DIAGRAM_W} ${DIAGRAM_H}`}
            className='absolute inset-0 h-full w-full'
            aria-hidden='true'
          >
            {nodes.map((node) => {
              const { x, y } = positionFor(node.angleDeg);
              return (
                <path
                  key={node.name}
                  d={pathFor(x, y)}
                  fill='none'
                  stroke={node.gold ? 'rgb(198 162 39)' : 'rgb(62 122 87)'}
                  strokeWidth={node.gold ? 2 : 1.75}
                  strokeOpacity={node.gold ? 0.7 : 0.5}
                />
              );
            })}
          </svg>

          <div
            className='absolute flex h-[150px] w-[150px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-canopy-forestDim text-center'
            style={{
              left: `${toPercent(CENTER.x, CENTER.y).left}%`,
              top: `${toPercent(CENTER.x, CENTER.y).top}%`,
              background:
                'radial-gradient(circle at 32% 28%, #16281D, #0A130E 72%)',
              boxShadow: '0 0 70px rgba(62,122,87,0.28)'
            }}
          >
            <span className='font-canopySans text-[17px] font-medium text-canopy-off'>
              Dharitri
            </span>
          </div>

          {nodes.map((node) => {
            const { x, y } = positionFor(node.angleDeg);
            const { left, top } = toPercent(x, y);
            return (
              <div
                key={node.name}
                className='absolute w-[175px] -translate-x-1/2 -translate-y-1/2 rounded-[12px] border border-canopy-line bg-canopy-bg2 px-5 py-4 shadow-[0_8px_24px_rgba(0,0,0,0.35)]'
                style={{ left: `${left}%`, top: `${top}%` }}
              >
                <p
                  className={
                    node.gold
                      ? 'text-[15px] font-semibold text-canopy-gold'
                      : 'text-[15px] font-semibold text-canopy-off'
                  }
                >
                  {node.name}
                </p>
                <p className='mt-1 text-[12px] text-canopy-offDim'>
                  {node.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Below 960px: same nodes, stacked list -- no attempt to scale the
            radial layout down. */}
        <div className='mx-auto grid max-w-md grid-cols-1 divide-y divide-canopy-line rounded-xl border border-canopy-line bg-canopy-bg2 min-[960px]:hidden'>
          {nodes.map((node) => (
            <div key={node.name} className='px-5 py-[14px]'>
              <p
                className={
                  node.gold
                    ? 'text-[14px] font-semibold text-canopy-gold'
                    : 'text-[14px] font-semibold text-canopy-off'
                }
              >
                {node.name}
              </p>
              <p className='mt-0.5 text-[11.5px] text-canopy-offDim'>
                {node.description}
              </p>
            </div>
          ))}
        </div>

        <p className='mx-auto mt-6 max-w-md text-center text-[13px] text-canopy-offDim'>
          Works with the assets and applications built on the Dharitri stack.
        </p>
      </div>
    </section>
  );
};
