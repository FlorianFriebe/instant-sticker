import React from 'react';
import { CrashLogBridge } from '../../native/crashLog';
import { ErrorFallback } from './ErrorFallback';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Catches render errors anywhere below it, logs them to the local crash log and
 * shows a friendly screen instead of a blank one. React only supports error
 * boundaries as class components, so this is the one class in the app.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    void CrashLogBridge.record('Anzeige-Fehler', error, info.componentStack ?? undefined);
  }

  private reset = () => this.setState({ hasError: false });

  override render() {
    if (this.state.hasError) return <ErrorFallback onRetry={this.reset} />;
    return this.props.children;
  }
}
