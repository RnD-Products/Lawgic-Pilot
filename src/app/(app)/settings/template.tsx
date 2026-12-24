// A template remounts on every screen change, so each settings section fades in and rises a few pixels instead of a hard cut. Reduced-motion users get no animation (see globals.css).
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
