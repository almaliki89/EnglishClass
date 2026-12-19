import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('Unhandled application error:', error);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleResetAndReload = (): void => {
    try {
      window.localStorage.removeItem('orbit_student_profile_session_v1');
      window.localStorage.removeItem('iraqi_english_student_state_v3');
    } catch {
      // Storage may be unavailable in restricted browsers.
    }
    window.location.href = '/';
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen w-full bg-paper text-ink flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full bg-surface border-4 border-ink p-6 sm:p-8 shadow-brutal-hero text-center space-y-4">
            <h1 className="text-2xl font-black">تعذر تحميل الصفحة مؤقتاً</h1>
            <p className="text-sm font-bold text-ink/75 leading-relaxed">
              حدث خطأ غير متوقع في المتصفح أو بسبب انقطاع مؤقت في الاتصال. جرّب تحديث الصفحة، أو إعادة الدخول من البداية.
            </p>
            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full py-3 bg-cobalt hover:bg-cobalt-hover text-surface font-black text-sm border-2 border-ink shadow-brutal-callout cursor-pointer"
              >
                تحديث الصفحة
              </button>
              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="w-full py-2.5 bg-paper hover:bg-yellow text-ink font-black text-xs border-2 border-ink cursor-pointer"
              >
                إعادة الدخول من البداية
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
