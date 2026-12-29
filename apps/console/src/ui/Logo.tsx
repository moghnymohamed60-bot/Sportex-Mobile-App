/** The logo on navy: the symbol with the name beside it. */
export function Logo({ tagline }: { tagline?: string }) {
  return (
    <span className={tagline ? 'logo logo-large' : 'logo'}>
      <img src="/logo.svg" alt="" />
      <span>
        Sportex
        {tagline ? <small>{tagline}</small> : null}
      </span>
    </span>
  );
}
