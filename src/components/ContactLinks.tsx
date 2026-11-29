/** 联系方式列表（About 页）：等宽小标签 + 内容，一行一条，悬停变砖红 */
const contacts = [
  { label: 'Email', value: 'shihaod.duan@gmail.com', href: 'mailto:shihaod.duan@gmail.com', external: false },
  { label: 'Instagram', value: '@moling025', href: 'https://www.instagram.com/moling025?igsh=MW50d2c2NmZhN21qMw%3D%3D&utm_source=qr', external: true },
  { label: 'LinkedIn', value: 'Shihao Duan', href: 'https://www.linkedin.com/in/dominicduan/', external: true },
  { label: 'NetEase Music', value: '张嗣泳', href: 'https://163cn.tv/KEO1mPA', external: true },
] as const;

export default function ContactLinks() {
  return (
    <ul className="divide-y divide-zinc-800 border-y border-zinc-800">
      {contacts.map((contact) => (
        <li key={contact.label}>
          <a
            href={contact.href}
            {...(contact.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className="group grid grid-cols-[8rem_1fr_auto] items-baseline gap-4 py-4 transition-colors hover:text-brick sm:grid-cols-[10rem_1fr_auto]"
          >
            <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-500 transition-colors group-hover:text-brick">
              {contact.label}
            </span>
            <span className="text-zinc-200 transition-colors group-hover:text-brick">{contact.value}</span>
            <span aria-hidden="true" className="font-mono text-xs text-zinc-600 transition-colors group-hover:text-brick">
              {contact.external ? '↗' : '→'}
            </span>
            {contact.external && <span className="sr-only">(opens in a new tab)</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}
