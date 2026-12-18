export default function PageHeader({ eyebrow, title, lead }: { eyebrow?: string; title: string; lead?: string }) {
  return (
    <div className="paper-pageheader border-b border-line bg-surface">
      <div className="mx-auto max-w-6xl px-5 py-14">
        {eyebrow && <p className="text-xs uppercase tracking-[0.18em] text-accent">{eyebrow}</p>}
        <h1 className="mt-2 text-4xl md:text-5xl leading-tight max-w-3xl">{title}</h1>
        {lead && <p className="mt-4 max-w-2xl text-lg text-muted leading-relaxed">{lead}</p>}
      </div>
    </div>
  );
}
