import { Component, type ErrorInfo, type ReactNode } from 'react'

/** 1つのタブで起きたエラーを、下部ナビや他タブへ波及させないための境界 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('画面の表示に失敗しました', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="flex h-full flex-col items-center justify-center gap-4 p-6 text-sm">
        <p>この画面を表示できませんでした。</p>
        <button
          type="button"
          onClick={() => this.setState({ failed: false })}
          className="rounded border border-brass px-4 py-2 text-sakura"
        >
          もう一度表示する
        </button>
      </div>
    )
  }
}
