import { Component } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

import { reportError } from "@/lib/errorReporter";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error, info) {
    reportError(error, {
      componentStack: info?.componentStack,
    });
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
    });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.handleReset);
      }

      return (
        <div
          role="alert"
          className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 py-12 text-center"
        >
          <AlertTriangle
            className="size-12 text-destructive"
            aria-hidden="true"
          />

          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight">
              Something went wrong
            </h2>

            <p className="max-w-md text-sm text-muted-foreground">
              An unexpected error occurred. Please try again.
            </p>
          </div>

          <button
            type="button"
            onClick={this.handleReset}
            className="flex h-10 items-center gap-2 rounded-md border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
