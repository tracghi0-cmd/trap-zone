import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'Đã xảy ra lỗi hiển thị không mong muốn.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <main className="flex h-screen w-screen items-center justify-center bg-[#172334] p-4">
          <div className="toy-panel flex w-[min(92vw,420px)] flex-col items-center gap-4 rounded-3xl bg-[#FFFDF7] p-6 text-center">
            <h1 className="font-display text-3xl font-extrabold text-[#FF4D5A]">
              Úi! Lỗi hiển thị nhẹ
            </h1>
            <p className="text-sm font-bold leading-relaxed text-[#334155]">
              Trò chơi gặp trục trặc nhỏ khi tải giao diện. Tiến độ của bạn trên máy vẫn được giữ an toàn!
            </p>
            {this.state.errorMessage && (
              <div className="w-full break-words rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 text-xs font-semibold text-[#64748b]">
                {this.state.errorMessage.slice(0, 160)}
              </div>
            )}
            <button
              type="button"
              onClick={this.handleReload}
              className="toy-btn w-full rounded-2xl bg-[#4ADE80] py-3 font-display text-xl font-extrabold text-[#162231]"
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
