// Shared field/status-banner recipe for the Sign and Verify tabs (Section
// K) -- pulled out of SignMessage.tsx into its own module so VerifySignature
// can import it without a SignMessage.tsx <-> VerifySignature.tsx circular
// dependency.
export const fieldLabelClassName =
  'mb-[7px] block font-canopyMono text-[11px] uppercase tracking-[0.08em] text-canopy-offDim';
export const textareaClassName =
  'block h-[110px] w-full resize-none rounded-[8px] border border-neutral-700 bg-neutral-950 p-3 text-sm leading-[1.5] text-canopy-off placeholder-canopy-offDim/60 focus:border-brand focus:outline-none';
export const statusBannerSuccessClassName =
  'flex items-center gap-[11px] rounded-[8px] border border-canopy-forestDim bg-canopy-forest/[0.12] px-3.5 py-3';
export const statusBannerErrorClassName =
  'flex items-center gap-[11px] rounded-[8px] border border-danger-600/35 bg-danger-950/40 px-3.5 py-3';
