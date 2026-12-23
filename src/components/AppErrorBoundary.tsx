import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class AppErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'שגיאה לא צפויה בטעינת האפליקציה',
    };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled gracefully via fallback UI
  }

  private handleReloadClean = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((r) => r.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // ignore cleanup errors and still reload
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        dir="rtl"
        lang="he"
        className="min-h-screen bg-[#F4F7F2] text-[#111C16] flex items-center justify-center p-5"
      >
        <div className="bg-white border border-[#CBD5CE] rounded-2xl shadow-md max-w-md w-full p-6 text-center space-y-4">
          <h1 className="font-display text-xl font-bold text-[#064E3B]">
            משהו השתבש בטעינת האפליקציה
          </h1>
          <p className="text-sm text-[#3F4D44]">
            ייתכן שנשמרה גרסה ישנה בדפדפן לאחר עדכון. הנתונים שלך שמורים בבטחה במכשיר.
          </p>
          {this.state.message && (
            <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#991B1B] break-words">
              {this.state.message}
            </div>
          )}
          <button
            type="button"
            onClick={this.handleReloadClean}
            className="w-full min-h-[44px] px-4 py-2.5 bg-[#0F764A] hover:bg-[#0B5A38] text-white text-sm font-bold rounded-xl transition-colors cursor-pointer"
          >
            רענן ונקה מטמון ישן
          </button>
        </div>
      </div>
    );
  }
}
