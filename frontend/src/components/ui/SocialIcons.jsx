/* Lucide v1 removed brand marks, so these are minimal inline outline icons. */
const icons = {
  Instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </>
  ),
  Facebook: <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8.5a.5.5 0 0 1 .5-.5Z" />,
  Pinterest: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M11 8.5c3-1 5.5.6 5 3.2-.4 2.3-2.6 3.3-4 2.3M12 11l-2.5 9" />
    </>
  ),
  TikTok: <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.5 2.6 2.2 4.2 5 4.5" />,
  YouTube: (
    <>
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="m10 9.5 5 2.5-5 2.5Z" />
    </>
  ),
}

export default function SocialIcons({ className = '' }) {
  return (
    <ul className={`flex items-center gap-5 ${className}`}>
      {Object.entries(icons).map(([name, paths]) => (
        <li key={name}>
          <a
            href={`https://www.${name.toLowerCase()}.com`}
            target="_blank"
            rel="noreferrer"
            aria-label={`AVENZA on ${name}`}
            className="block opacity-70 transition-opacity duration-300 hover:opacity-100"
          >
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {paths}
            </svg>
          </a>
        </li>
      ))}
    </ul>
  )
}
