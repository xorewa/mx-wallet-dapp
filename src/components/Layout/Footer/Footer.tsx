import { useState, useEffect } from 'react';
import { useGetNetworkConfig } from 'lib/sdkDapp';

import { version } from '../../../../package.json';

// Slim single-row bar (Section D of the design handoff) -- replaces the
// old centered, stacked "Made with ♥" footer. Network name is read live
// (matches the mockup's "LDevnet build 3.0.0" on an LDevnet build without
// hardcoding the network), and the trailing git hash is kept even though
// the mockup only shows the bare package version -- it's real, already
// -collected build data (see version.json, written at build time by
// src/scripts/createVersionFile) and more useful for support than the
// mockup's illustrative simplification. No "Docs" link -- no docs site
// exists yet to point it at; adding one would be a guessed URL.
export const Footer = () => {
  const {
    network: { name: networkName }
  } = useGetNetworkConfig();
  const [walletVersion, setWalletVersion] = useState<string | null>(null);

  useEffect(() => {
    const loadVersion = async () => {
      try {
        const versionModule = await import('../../../../version.json');
        setWalletVersion(versionModule.hash);
      } catch (error) {
        console.error('Failed to load version information', error);
        setWalletVersion(null);
      }
    };

    loadVersion();
  }, []);

  return (
    <footer className='mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 border-t border-canopy-line px-6 py-4 text-[13px] text-canopy-offDim sm:flex-row sm:px-10'>
      <span>
        Dharitri Wallet · {networkName} build {version}
        {walletVersion && `-${walletVersion}`}
      </span>
      <a
        className='text-canopy-offDim hover:cursor-pointer hover:text-canopy-off hover:underline'
        href='/disclaimer'
      >
        Disclaimer
      </a>
    </footer>
  );
};
