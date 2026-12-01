import { Component } from "react";

// WEEK 9: the safety net for the whole app
// If any component crashes while showing the page, this catches it
// and shows a "Something went wrong" screen instead of a blank page.
//
// This has to be a class component (not a function like our other files)
// because only class components can catch crashes in React.

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    // remembers if something crashed, starts as false
    this.state = { hasError: false, message: "" };
  }

  // React calls this when something inside crashes
  // it flips hasError to true so we show the backup screen
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error.message };
  }

  // React also calls this when something crashes
  // we print it to the console so we can see what broke
  componentDidCatch(error, info) {
    console.error("ErrorBoundary caught a crash:", error, info.componentStack);
  }

  // the "Try again" button, resets and tries to show the page again
  handleTryAgain = () => {
    this.setState({ hasError: false, message: "" });
  };

  render() {
    // if statement that checks if something crashed
    // if so, show the backup screen
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <h1>Something went wrong</h1>
          <p>This page ran into a problem. You can try again or go back to the listings.</p>
          <p className="error-boundary-details">{this.state.message}</p>
          <div className="error-boundary-buttons">
            <button className="error-boundary-btn" onClick={this.handleTryAgain}>
              Try again
            </button>
            {/* a normal link here so the whole app fully reloads */}
            <a className="error-boundary-btn error-boundary-btn-light" href="/">
              Back to listings
            </a>
          </div>
        </div>
      );
    }

    // if nothing crashed, just show the page like normal
    return this.props.children;
  }
}

export default ErrorBoundary;