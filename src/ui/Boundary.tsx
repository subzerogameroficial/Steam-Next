import { React, log } from "../compatibility/contracts";
export class Boundary extends React.Component<
  { area: string; onFailure?: () => void; fallback?: React.ReactNode; children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(e: Error) {
    log(this.props.area, e);
    this.props.onFailure?.();
  }
  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}
