/**
 * Top bar over the stage: wordmark, product name and tagline. Text only:
 * no logo artwork is reproduced.
 */
export function AppHeader() {
  return (
    <header className="pointer-events-none relative z-20 flex items-center gap-4 px-5 py-4 lg:px-8 lg:py-5">
      <span className="text-2xl font-semibold tracking-tight text-ink lg:text-[28px]">bask</span>
      <span aria-hidden className="h-6 w-px bg-ink/15" />
      <h1 className="text-base font-semibold text-ink lg:text-lg">Product Lab</h1>
      <span aria-hidden className="hidden h-5 w-px bg-ink/15 sm:block" />
      <p className="hidden text-sm text-muted sm:block lg:text-base">Design. Customize. Visualize.</p>
    </header>
  );
}
