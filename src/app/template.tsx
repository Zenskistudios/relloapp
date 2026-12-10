/** A fresh copy of this wrapper mounts on every page change, so each page eases in. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-fade">{children}</div>
}
