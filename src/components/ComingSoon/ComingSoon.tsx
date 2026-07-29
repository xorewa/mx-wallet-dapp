interface ComingSoonProps {
  title: string;
}

export const ComingSoon = ({ title }: ComingSoonProps) => (
  <div className='flex flex-col items-center justify-center gap-2 py-24 text-center'>
    <h2 className='text-2xl font-bold text-neutral-200'>{title}</h2>
    <p className='text-neutral-500'>
      This screen isn&apos;t built yet — coming in a later phase.
    </p>
  </div>
);
