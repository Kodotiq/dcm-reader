import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: any;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    // You can log error info here if needed
    // console.error('ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 32, color: '#fff', background: '#1e293b', borderRadius: 12, margin: 32, textAlign: 'center' }}>
          <h2 style={{ color: '#f87171', marginBottom: 16 }}>Something went wrong.</h2>
          <pre style={{ color: '#f1f5f9', background: '#334155', padding: 16, borderRadius: 8, overflowX: 'auto' }}>
            {String(this.state.error)}
          </pre>
          <div style={{ color: '#94a3b8', marginTop: 16 }}>
            Please check your code or contact support.
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
