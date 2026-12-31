/** The Telugu pages. The class sets letter shapes and line heights that suit Telugu (see globals.css). */
export default function TeluguLayout({ children }: LayoutProps<"/te/vastu">) {
  return (
    <div lang="te" className="lang-te">
      {children}
    </div>
  );
}
