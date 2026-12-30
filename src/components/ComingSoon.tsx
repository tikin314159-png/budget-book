/** 未実装タブ用の仮表示 */
export function ComingSoon({ title }: { title: string }) {
  return (
    <section className="flex h-full flex-col items-center justify-center gap-3">
      <h1 className="font-serif text-xl tracking-wider">{title}</h1>
      <p className="text-sm text-muted">準備中です。</p>
    </section>
  )
}
