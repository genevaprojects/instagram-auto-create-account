import type { SVGProps } from 'react'

const Icon = (p: SVGProps<SVGSVGElement>) => (
  <svg aria-hidden viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p} />
)
export const WaveIcon = () => <Icon><path d="M2.5 15c3 0 3.5-7 7-7s4 8 7 8 3-3.5 5-3.5" /></Icon>
export const MonthsIcon = () => <Icon><path d="M4 19v-5M8 19V9M12 19v-8M16 19V5M20 19v-7" /></Icon>
export const TodayIcon = () => <Icon><circle cx="12" cy="12" r="4.2" /><path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1" /></Icon>
export const ShareIcon = () => <Icon><path d="M12 15V3.5M8 7l4-3.8L16 7M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12" /></Icon>
export const MoonIcon = () => <Icon><path d="M20 14.2A8 8 0 0 1 9.8 4 8 8 0 1 0 20 14.2Z" /></Icon>
export const SunIcon = TodayIcon
export const PersonIcon = () => <Icon><circle cx="12" cy="8.2" r="3.7" /><path d="M4.8 20c.800-3.8 3.6-5.7 7.2-5.7s6.4 1.9 7.2 5.7" /></Icon>
export const LockIcon = () => <Icon width="18" height="18"><rect x="5" y="10.5" width="14" height="9.5" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></Icon>
export const CheckIcon = () => <Icon width="18" height="18"><path d="m5 12.5 4.5 4.5L19 7.5" /></Icon>
export const CloseIcon = () => <Icon><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" /></Icon>
export const PrevIcon = () => <Icon><path d="M14.5 5.5 8 12l6.5 6.5" /></Icon>
export const NextIcon = () => <Icon><path d="M9.5 5.5 16 12l-6.5 6.5" /></Icon>
export const DownIcon = () => <Icon width="18" height="18"><path d="m6 9.5 6 6 6-6" /></Icon>
