import type { ReactNode, SVGProps } from 'react'

export interface DoodleIconProps extends SVGProps<SVGSVGElement> {
  size?: number
}

const ACCENT = '#D1A859'

function DoodleBase({
  size = 24,
  children,
  ...props
}: DoodleIconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  )
}

export function DoodleLogo(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <path
        d="M4.5 12.5 16 7l11.5 5.5L16 18 4.5 12.5Z"
        fill={ACCENT}
        fillOpacity="0.3"
      />
      <path d="M4.5 12.5 16 7l11.5 5.5L16 18 4.5 12.5Z" />
      <path d="M9 15v5.5c0 1.8 3.2 3.5 7 3.5s7-1.7 7-3.5V15" />
      <path d="M27.5 12.5v6.2" stroke={ACCENT} />
      <circle cx="27.5" cy="20.7" r="1.7" fill={ACCENT} stroke="none" />
    </DoodleBase>
  )
}

export function DoodleBook(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <path
        d="M5.5 7.5c3.2-1.2 6.4-1 9.6 1v16c-3-2-6.2-2.3-9.6-1V7.5Z"
        fill={ACCENT}
        fillOpacity="0.2"
      />
      <path d="M26.5 7.5c-3.2-1.2-6.4-1-9.6 1v16c3-2 6.2-2.3 9.6-1V7.5Z" />
      <path d="M15.6 8.2c.5-1.2.5-2.4.1-3.6" stroke={ACCENT} />
    </DoodleBase>
  )
}

export function DoodleUsers(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <circle cx="12" cy="11" r="4" fill={ACCENT} fillOpacity="0.18" />
      <path d="M4.5 26c.4-4.6 3.4-7.4 7.5-7.4s7.1 2.8 7.5 7.4" />
      <circle cx="22.8" cy="12.2" r="3.1" stroke={ACCENT} />
      <path d="M21 18.6c3.6-.2 6.3 2.5 6.6 6.4" stroke={ACCENT} />
    </DoodleBase>
  )
}

export function DoodleDashboard(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <rect x="5" y="5" width="9" height="9" rx="2" />
      <rect x="18" y="5" width="9" height="9" rx="2" stroke={ACCENT} />
      <rect x="5" y="18" width="9" height="9" rx="2" stroke={ACCENT} />
      <rect
        x="18"
        y="18"
        width="9"
        height="9"
        rx="2"
        fill={ACCENT}
        fillOpacity="0.28"
      />
    </DoodleBase>
  )
}

export function DoodleRadio(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <circle cx="16" cy="16" r="3" fill={ACCENT} stroke={ACCENT} />
      <path d="M10.2 10.2a8.2 8.2 0 0 0 0 11.6" />
      <path d="M21.8 10.2a8.2 8.2 0 0 1 0 11.6" />
      <path d="M6.4 6.4a13.6 13.6 0 0 0 0 19.2" opacity="0.55" />
      <path d="M25.6 6.4a13.6 13.6 0 0 1 0 19.2" opacity="0.55" />
    </DoodleBase>
  )
}

export function DoodleSettings(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <circle cx="16" cy="16" r="8.4" />
      <circle cx="16" cy="16" r="4.2" fill={ACCENT} fillOpacity="0.3" />
      <path d="M16 4.6v3.1M16 24.3v3.1M4.6 16h3.1M24.3 16h3.1M8 8l2.2 2.2M21.8 21.8 24 24M24 8l-2.2 2.2M10.2 21.8 8 24" />
    </DoodleBase>
  )
}

export function DoodleShield(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <path
        d="M16 4.8 25.5 8v7.3c0 5.4-3.8 9.4-9.5 11.7-5.7-2.3-9.5-6.3-9.5-11.7V8L16 4.8Z"
        fill={ACCENT}
        fillOpacity="0.16"
      />
      <path d="m11.8 15.8 3 3.1 5.6-6" stroke={ACCENT} />
    </DoodleBase>
  )
}

export function DoodleUser(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <circle cx="16" cy="10.8" r="4.6" fill={ACCENT} fillOpacity="0.22" />
      <path d="M7 26c.6-5 4-8 9-8s8.4 3 9 8" />
    </DoodleBase>
  )
}

export function DoodleSearch(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <circle cx="14" cy="14" r="7.2" />
      <path d="m19.5 19.5 6 6" strokeWidth={2.6} />
      <path d="M10.8 11.2a4.4 4.4 0 0 1 3.4-1.9" stroke={ACCENT} />
    </DoodleBase>
  )
}

export function DoodleArrowRight(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <path d="M5 16.2c6.7-.5 13.4-.6 20.2-.2" />
      <path d="m19.5 10 6 6-6 6" stroke={ACCENT} />
    </DoodleBase>
  )
}

export function DoodleSparkles(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <path
        d="M16 4.5c.7 4 1.8 5.1 5.8 5.8-4 .7-5.1 1.8-5.8 5.8-.7-4-1.8-5.1-5.8-5.8 4-.7 5.1-1.8 5.8-5.8Z"
        fill={ACCENT}
        fillOpacity="0.32"
      />
      <path d="M24.2 18.2c.35 2 .9 2.55 2.9 2.9-2 .35-2.55.9-2.9 2.9-.35-2-.9-2.55-2.9-2.9 2-.35 2.55-.9 2.9-2.9Z" />
      <path d="M8 20.2c.3 1.7.75 2.15 2.45 2.45C8.75 23 8.3 23.45 8 25.15 7.7 23.45 7.25 23 5.55 22.65 7.25 22.35 7.7 21.9 8 20.2Z" stroke={ACCENT} />
    </DoodleBase>
  )
}

export function DoodlePlay(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <circle cx="16" cy="16" r="10.5" fill={ACCENT} fillOpacity="0.16" />
      <path d="m13 11 8 5-8 5V11Z" fill={ACCENT} />
    </DoodleBase>
  )
}

export function DoodleTarget(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <circle cx="16" cy="16" r="10" />
      <circle cx="16" cy="16" r="5.8" stroke={ACCENT} />
      <circle cx="16" cy="16" r="1.8" fill={ACCENT} stroke="none" />
      <path d="M16 3v3M16 26v3M3 16h3M26 16h3" opacity="0.6" />
    </DoodleBase>
  )
}

export function DoodleCompass(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <circle cx="16" cy="16" r="11" fill={ACCENT} fillOpacity="0.12" />
      <path
        d="m11 21 3.4-3.4L21 11l-3.4 6.6L11 21Z"
        fill={ACCENT}
        fillOpacity="0.3"
      />
      <path d="m14.4 17.6 4.6 1.4-1.4-4.6" />
    </DoodleBase>
  )
}

export function DoodleLayers(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <path
        d="m16 5 10 5-10 5L6 10l10-5Z"
        fill={ACCENT}
        fillOpacity="0.24"
      />
      <path d="m6 15.5 10 5 10-5" />
      <path d="m6 21 10 5 10-5" stroke={ACCENT} />
    </DoodleBase>
  )
}

export function DoodleTrending(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <path d="M5 24c3-1.5 5.2-4 7-7.4 1.4 1.6 2.6 2 4.3.9 2-1.3 2.7-3.4 3.7-6.5" />
      <path d="M18.5 11h5.5v5.5" stroke={ACCENT} />
      <path d="m23 12-3 4-3 2" stroke={ACCENT} />
    </DoodleBase>
  )
}

export function DoodleClock(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <circle cx="16" cy="16" r="10.5" fill={ACCENT} fillOpacity="0.12" />
      <path d="M16 9v7.4l4.8 2.8" stroke={ACCENT} />
    </DoodleBase>
  )
}

export function DoodleCheck(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <path d="m6 17 6.4 6.2L26 8.6" strokeWidth={2.5} />
      <path d="M8 9.5c1.5-1 3-1.4 4.6-1.2" stroke={ACCENT} opacity="0.75" />
    </DoodleBase>
  )
}

export function DoodleStar(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <path
        d="m16 5 3.2 6.6 7.2 1-5.2 5 1.3 7.1L16 21.3l-6.5 3.4 1.3-7.1-5.2-5 7.2-1L16 5Z"
        fill={ACCENT}
        fillOpacity="0.28"
      />
    </DoodleBase>
  )
}

export function DoodleCode(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <path d="m12 9-7 7 7 7" />
      <path d="m20 9 7 7-7 7" />
      <path d="m18 6-4 20" stroke={ACCENT} />
    </DoodleBase>
  )
}

export function DoodleDatabase(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <ellipse cx="16" cy="8.5" rx="9" ry="3.5" fill={ACCENT} fillOpacity="0.22" />
      <path d="M7 8.5v15c0 2 4 3.5 9 3.5s9-1.5 9-3.5v-15" />
      <path d="M7 16c0 2 4 3.5 9 3.5s9-1.5 9-3.5" stroke={ACCENT} />
    </DoodleBase>
  )
}

export function DoodlePalette(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <path d="M16 5c-6.3 0-11 4.5-11 10.4 0 5 3.6 8.4 7.4 6.9 2.5-1 1.3-3.3 3.1-4.2 1.7-.9 3 .4 5.6-.2C23.7 17.2 27 14 27 11c0-3.5-4.7-6-11-6Z" />
      <circle cx="11" cy="12" r="1.4" fill={ACCENT} stroke="none" />
      <circle cx="16" cy="9.5" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="21" cy="12.5" r="1.4" fill={ACCENT} stroke="none" />
    </DoodleBase>
  )
}

export function DoodleLightbulb(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <path
        d="M16 4.5a7.5 7.5 0 0 0-4.5 13.5c.9.7 1.4 1.6 1.4 2.6v1.2h6.2v-1.2c0-1 .5-1.9 1.4-2.6A7.5 7.5 0 0 0 16 4.5Z"
        fill={ACCENT}
        fillOpacity="0.24"
      />
      <path d="M13 25h6M13.7 28h4.6" />
      <path d="M16 8.2v4.4" stroke={ACCENT} />
    </DoodleBase>
  )
}

export function DoodleHeart(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <path
        d="M16 26S5 19.5 5 12.8C5 9.6 7.4 7.5 10.3 7.5c2.1 0 3.9 1.1 5.7 3.3 1.8-2.2 3.6-3.3 5.7-3.3 2.9 0 5.3 2.1 5.3 5.3C27 19.5 16 26 16 26Z"
        fill={ACCENT}
        fillOpacity="0.22"
      />
    </DoodleBase>
  )
}

export function DoodleGlobe(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <circle cx="16" cy="16" r="10.5" />
      <path d="M5.8 13h20.4M5.8 19h20.4M16 5.2c3.2 3 3.2 18.6 0 21.6M16 5.2c-3.2 3-3.2 18.6 0 21.6" stroke={ACCENT} />
    </DoodleBase>
  )
}

export function DoodleChat(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <path
        d="M6 8.5c0-1.7 1.3-3 3-3h14c1.7 0 3 1.3 3 3v9c0 1.7-1.3 3-3 3h-7l-6 4v-4H9c-1.7 0-3-1.3-3-3v-9Z"
        fill={ACCENT}
        fillOpacity="0.16"
      />
      <path d="M11 11.5h10M11 15.5h6" stroke={ACCENT} />
    </DoodleBase>
  )
}

export function DoodleShare(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <circle cx="8" cy="16" r="2.6" fill={ACCENT} fillOpacity="0.3" />
      <circle cx="23" cy="8" r="2.6" />
      <circle cx="23" cy="24" r="2.6" />
      <path d="m10.3 14.7 10.3-5.3M10.3 17.3l10.3 5.3" />
    </DoodleBase>
  )
}

export function DoodleMail(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <rect x="5" y="8" width="22" height="16" rx="3" fill={ACCENT} fillOpacity="0.16" />
      <path d="m6 10 10 7 10-7" />
    </DoodleBase>
  )
}

export function DoodleUnderline(props: DoodleIconProps) {
  return (
    <DoodleBase {...props} viewBox="0 0 160 20" preserveAspectRatio="none">
      <path d="M3 13c25-8 49-9 74-4 22 4 48 4 80-2" stroke={ACCENT} strokeWidth={4} />
    </DoodleBase>
  )
}

export function DoodleArrowCurve(props: DoodleIconProps) {
  return (
    <DoodleBase {...props}>
      <path d="M5 7c9 1 15 4 18 10" stroke={ACCENT} strokeWidth={2.4} />
      <path d="m19 12 5 5 5-4" stroke={ACCENT} strokeWidth={2.4} />
    </DoodleBase>
  )
}
