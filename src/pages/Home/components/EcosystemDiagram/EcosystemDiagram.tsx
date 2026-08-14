// "Works with — not ours" section (Section D of the design handoff):
// independent, third-party tools that already work with a Dharitri account
// because Dharitri runs on MultiversX technology. Replaces an earlier
// radial "branching diagram" version of this component that mixed in
// DRWA/Solum/DugongPay (Dugong Global Services' own products, built ON
// Dharitri L1) alongside Ledger -- those three belong in StackSection's
// "Five layers, one account" instead, since they're part of the stack this
// wallet is infrastructure for, not independent tools that merely support
// it. Dashed borders (vs. StackSection's solid ones) are the visual cue
// that nothing in this grid is Dharitri's to vouch for.
interface WorksWithEntry {
  name: string;
  description: string;
  operator: string;
}

const worksWith: WorksWithEntry[] = [
  {
    name: 'Ledger',
    description: 'Hardware signing',
    operator: 'Ledger SAS'
  },
  {
    name: 'xPortal',
    description: 'Mobile wallet, QR sign-in',
    operator: 'MultiversX'
  },
  {
    name: 'MetaMask',
    description: 'Bridge in from EVM',
    operator: 'Consensys'
  },
  {
    name: 'xExchange',
    description: 'MultiversX-ecosystem DEX, reachable from Hub',
    operator: 'Third party'
  }
];

export const EcosystemDiagram = () => {
  return (
    <section id='ecosystem' className='px-6 py-14 sm:px-10'>
      <div className='mx-auto max-w-6xl'>
        <p className='mb-2 font-canopyMono text-[12.5px] font-semibold uppercase tracking-[0.1em] text-canopy-gold'>
          Works with — not ours
        </p>
        <h2 className='mb-4 text-[26px] font-normal text-canopy-off'>
          Independent tools that support your account.
        </h2>
        <p className='mb-8 max-w-2xl text-[14px] text-canopy-offDim'>
          Dharitri runs on MultiversX technology, so these third-party products
          already work. They&apos;re operated by their own teams — we don&apos;t
          control them or vouch for them.
        </p>

        <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4'>
          {worksWith.map((entry) => (
            <div
              key={entry.name}
              className='rounded-xl border border-dashed border-canopy-line p-5'
            >
              <div className='mb-1 flex items-start justify-between gap-2'>
                <p className='text-[15px] font-semibold text-canopy-off'>
                  {entry.name}
                </p>
                <span className='mt-0.5 shrink-0 font-canopyMono text-[10px] uppercase tracking-[0.06em] text-canopy-offDim/70'>
                  {entry.operator}
                </span>
              </div>
              <p className='text-[13px] text-canopy-offDim'>
                {entry.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
