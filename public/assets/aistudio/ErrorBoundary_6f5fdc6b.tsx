import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorName: string;
  errorMessage: string;
  errorStack: string;
  componentStack: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorName: '',
    errorMessage: '',
    errorStack: '',
    componentStack: '',
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      errorName: error?.name || 'Error',
      errorMessage: error?.message || 'Đã xảy ra lỗi hiển thị không mong muốn.',
      errorStack: error?.stack || '',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('UI ErrorBoundary caught:', error, info);
    this.setState({
      componentStack: info?.componentStack || '',
    });
  }

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      const detail = [this.state.errorStack, this.state.componentStack]
        .filter(Boolean)
        .join('\n\n--- Component Stack ---\n')
        .slice(0, 2200);

      return (
        <main
          role="alert"
          className="fixed inset-0 z-[9999] flex items-center justify-center overflow-auto bg-[#09090b] p-5 font-mono text-[#f87171]"
        >
          <div className="flex w-full max-w-[680px] flex-col gap-3 rounded-2xl border-2 border-[#ef4444] bg-[#050507] p-5 shadow-[0_0_28px_rgba(239,68,68,0.28)]">
            <h1 className="text-lg font-extrabold text-[#ef4444] sm:text-xl">
              ⚠ LỖI HIỂN THỊ REACT — TRAP ZONE
            </h1>
            <div className="break-words text-sm font-bold text-[#fca5a5]">
              {this.state.errorName}: {this.state.errorMessage}
            </div>
            {detail && (
              <pre className="max-h-[240px] overflow-auto whitespace-pre-wrap break-words rounded-lg border border-[#7f1d1d] bg-[#110709] p-3 text-[11px] leading-relaxed text-[#fecaca]">
                {detail}
              </pre>
            )}
            <p className="text-xs text-[#f87171]/80">
              Tiến độ chơi trên máy của bạn vẫn được giữ nguyên.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full cursor-pointer rounded-xl bg-[#ef4444] py-3 text-sm font-extrabold tracking-wide text-white hover:bg-[#dc2626] active:scale-[0.99]"
            >
              TẢI LẠI TRÒ CHƠI
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
