import { Component } from "react";
import { TriangleAlert, RotateCw } from "lucide-react";

// Catches errors thrown while the app is drawing. Without it React removes the
// whole page and the visitor sees a blank screen. This shows what went wrong.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("App crashed:", error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="container">
        <div className="card">
          <div className="row">
            <span className="label nft-title">
              <TriangleAlert size={16} />
              Something went wrong
            </span>
          </div>
          <p className="nft-note">
            The page hit an error and could not draw. Reloading often fixes it.
            If it keeps happening, send this message to the developer:
          </p>
          <pre className="crash-detail">
            {String(this.state.error?.message || this.state.error)}
          </pre>
          <button className="btn" onClick={() => window.location.reload()}>
            <RotateCw size={16} /> Reload
          </button>
        </div>
      </div>
    );
  }
}
