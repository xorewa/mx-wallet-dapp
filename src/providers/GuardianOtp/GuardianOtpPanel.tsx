import { createRoot } from 'react-dom/client';
import { GuardianOtpModalContent } from './GuardianOtpModalContent';

// Mirrors BaseFileLoginPanel's imperative render-into-a-detached-root pattern
// (used for password re-entry), but that base class's generic return type is
// constrained to { privateKey, address } for login panels specifically --
// this prompt only ever needs a single OTP code, so it stands alone rather
// than force-fitting that shape.
export class GuardianOtpPanel {
  private static instance: GuardianOtpPanel;

  public static getInstance(): GuardianOtpPanel {
    if (!GuardianOtpPanel.instance) {
      GuardianOtpPanel.instance = new GuardianOtpPanel();
    }

    return GuardianOtpPanel.instance;
  }

  // Resolves the entered code, or null if the user closed the prompt.
  public showPanel(): Promise<string | null> {
    return new Promise((resolve) => {
      const panelRoot = document.createElement('div');
      document.body.appendChild(panelRoot);
      const root = createRoot(panelRoot);

      const cleanup = () => {
        root.unmount();
        if (panelRoot.parentNode) {
          panelRoot.parentNode.removeChild(panelRoot);
        }
      };

      const handleSubmit = (code: string) => {
        cleanup();
        resolve(code);
      };

      const handleClose = () => {
        cleanup();
        resolve(null);
      };

      root.render(
        <GuardianOtpModalContent
          isOpen={false}
          onSubmit={handleSubmit}
          onClose={handleClose}
        />
      );

      setTimeout(() => {
        root.render(
          <GuardianOtpModalContent
            isOpen={true}
            onSubmit={handleSubmit}
            onClose={handleClose}
          />
        );
      }, 0);
    });
  }
}
