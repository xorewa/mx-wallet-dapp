import { useEffect, useState } from 'react';
import { useGetNetworkConfig } from 'lib/sdkDapp';
import { version } from '../../../../../package.json';

// "Canopy Split" footer (canopy-unlock-dev-spec.md §3.4 / prototype
// .s1-footer-full), scoped to the Unlock screen only -- deliberately NOT a
// change to the shared src/components/Layout/Footer, which Home.tsx also
// uses and which has different copy ("MultiversX team", no year, is a link).
// Reuses that component's exact real data source (package.json version +
// the git-hash written to version.json at build time by
// src/scripts/createVersionFile), just with this screen's own two-line
// layout/copy/year.
export const CanopyFooter = () => {
  const {
    network: { name: networkName }
  } = useGetNetworkConfig();
  const [walletVersion, setWalletVersion] = useState<string | null>(null);

  useEffect(() => {
    const loadVersion = async () => {
      try {
        const versionModule = await import('../../../../../version.json');
        setWalletVersion(versionModule.hash);
      } catch (error) {
        console.error('Failed to load version information', error);
        setWalletVersion(null);
      }
    };

    loadVersion();
  }, []);

  return (
    <footer className='relative z-10 border-t border-canopy-line bg-canopy-bg px-8 py-[18px] text-center font-canopyMono text-[11px] leading-[1.8] text-canopy-offDim'>
      {walletVersion && (
        <div>
          {networkName} Build {version}-{walletVersion}
        </div>
      )}
      <div>Made with ♥ by the Dharitri team, {new Date().getFullYear()}</div>
      <a
        href='/disclaimer'
        className='mt-1 inline-block underline decoration-canopy-lineStrong decoration-1 underline-offset-[3px] hover:text-canopy-off focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest'
      >
        Disclaimer
      </a>
    </footer>
  );
};
