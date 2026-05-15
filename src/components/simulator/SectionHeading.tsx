export function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="sim-section-head">
      <h2 className="sim-section-title">{title}</h2>
      {subtitle && <p className="sim-section-sub">{subtitle}</p>}
    </header>
  );
}
