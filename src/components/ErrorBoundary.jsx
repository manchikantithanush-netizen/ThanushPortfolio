import { Component } from 'react';

/**
 * Wraps the third-party / effect-heavy visual components so that if any of them
 * throws at runtime, it degrades to a fallback instead of taking the whole page
 * down with it.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    // Keep a breadcrumb in the console; never surface a crash to the visitor.
    // eslint-disable-next-line no-console
    console.warn('A visual component failed and was skipped:', error);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }
    return this.props.children;
  }
}
