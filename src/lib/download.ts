/** 文字の内容を、端末へファイルとして保存する */
export function downloadFile(name: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // すぐ破棄すると保存が始まらないブラウザがあるため、少し待つ
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
