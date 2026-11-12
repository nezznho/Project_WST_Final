import { AlertTriangle, RotateCw } from 'lucide-react'
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  error: Error | null
}

/**
 * Catches rendering errors so one broken widget doesn't blank the whole app.
 * (Error boundaries must still be class components in React 18.)
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI error caught by ErrorBoundary:', error, info.componentStack)
  }

  reset = () => this.setState({ error: null })

  render() {
    if (!this.state.error) return this.props.children
    if (this.props.fallback) return this.props.fallback

    return (
      <div role="alert" className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-card px-6 py-12 text-center">
        <span className="grid size-11 place-items-center rounded-full bg-red-50 text-red-600">
          <AlertTriangle className="size-5" />
        </span>
        <div>
          <p className="font-semibold">Something went wrong on this page</p>
          <p className="mt-1 text-sm text-muted-foreground">{this.state.error.message}</p>
        </div>
        <Button variant="outline" size="sm" onClick={this.reset}>
          <RotateCw /> Try again
        </Button>
      </div>
    )
  }
}
