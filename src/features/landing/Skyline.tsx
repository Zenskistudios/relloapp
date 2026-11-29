/** An original, simplified city silhouette used as decoration. */
export function Skyline({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M0 120V92h18V70h22v22h10V54h26v38h8V76h16V40h8V24h4v16h8v36h12v16h10V60h30v32h8V48l14-12 14 12v44h10V72h20V30h24v42h8v20h12V58h28v34h8V80h18V46h6V8h3v38h7v34h14v12h12V66h24v26h10v28Z"
      />
    </svg>
  )
}
