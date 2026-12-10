import { DoodleLogo } from '../../assets/icons'

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <span className="brand" style={light ? { color: '#fbf4e6' } : undefined}>
      <span className="brand__mark" aria-hidden="true">
        <DoodleLogo size={26} />
      </span>
      <span className="brand__text">
        Learn<span>ClassRoom</span>
      </span>
    </span>
  )
}
