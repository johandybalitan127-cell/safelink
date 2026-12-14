import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[SafeLink ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className="min-h-screen bg-[#0B0614] text-[#F8F5FF] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#160D29] border border-purple-500/30 p-6 text-center space-y-4">
            <img src="/logo-transparent.png" alt="SafeLink AI" className="h-14 mx-auto object-contain" />
            <h1 className="text-lg font-semibold">SafeLink AI</h1>
            <p className="text-xs text-purple-200/80">
              Ocurrió un error al cargar un componente visual. Haz clic abajo para recargar.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-medium"
            >
              Recargar página
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
