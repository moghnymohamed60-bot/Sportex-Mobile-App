import { icons } from '@sportex/ui/src/icons.gen';

export type IconName = keyof typeof icons;

const directional: ReadonlySet<IconName> = new Set<IconName>(['back', 'chevron', 'return']);

/** Decorative. Give the control around it a label. */
export function Icon({ name, size }: { name: IconName; size?: number }) {
  const icon = icons[name];
  return (
    <svg
      aria-hidden
      className={directional.has(name) ? 'icon icon-directional' : 'icon'}
      width={size ?? icon.size}
      height={size ?? icon.size}
      viewBox={`0 0 ${icon.size} ${icon.size}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={icon.strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icon.paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
