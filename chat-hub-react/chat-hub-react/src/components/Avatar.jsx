const COLORS = ['#2f5bea', '#7c3fd1', '#0f766e', '#c2410c', '#be185d'];

export default function Avatar({ name, size = 40 }) {
  const initials = name.replace(/^((Prof|Dr|Asst|Assoc)\.\s*)+/, '').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const color = COLORS[[...name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % COLORS.length];
  return <span className="avatar" style={{ '--s': `${size}px`, background: color, color: '#fff' }}>{initials}</span>;
}
