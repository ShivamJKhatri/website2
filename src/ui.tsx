export function Ph({ label, img, className = '' }: { label: string; img?: string; className?: string }) {
  return img
    ? <img className={`ph ${className}`} src={img} alt={label} loading="lazy" decoding="async" />
    : <div className={`ph ${className}`}><span>[ {label} ]</span></div>;
}

export function Chips({ items }: { items: string[] }) {
  return <div className="chips">{items.map(t => <span key={t} className={t.includes('Certified') ? 'hot' : ''}>{t}</span>)}</div>;
}
