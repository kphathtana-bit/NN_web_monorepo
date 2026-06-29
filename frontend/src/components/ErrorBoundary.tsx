import React, { Component, ErrorInfo, ReactNode } from "react";
import { Button } from "./ui/button";
import { AlertTriangle, RotateCw, Copy } from "lucide-react";
import { toast } from "sonner";

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleCopy = () => {
    if (this.state.error) {
      navigator.clipboard.writeText(
        `Error: ${this.state.error.message}\nStack: ${this.state.error.stack}\nComponent Stack: ${this.state.errorInfo?.componentStack}`
      );
      toast.success("Đã sao chép chi tiết lỗi vào bộ nhớ tạm!");
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background p-6">
          <div className="w-full max-w-2xl bg-card border border-destructive/20 rounded-3xl p-8 shadow-elevated text-left space-y-6 animate-scale-in">
            <div className="flex items-center gap-4 text-destructive">
              <div className="p-3 bg-destructive/10 rounded-2xl">
                <AlertTriangle className="h-8 w-8" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">Đã xảy ra lỗi hệ thống (System Error)</h1>
                <p className="text-muted-foreground text-sm">React component crashed during runtime rendering.</p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-semibold text-foreground text-sm">Chi tiết lỗi (Error Details):</p>
              <pre className="bg-secondary/40 p-4 rounded-xl text-xs font-mono overflow-auto max-h-60 border text-destructive max-w-full">
                {this.state.error?.toString()}
                {"\n\n"}
                {this.state.error?.stack}
                {"\n\n"}
                {this.state.errorInfo?.componentStack}
              </pre>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button 
                onClick={() => window.location.reload()} 
                className="gradient-primary text-primary-foreground flex items-center gap-2 rounded-xl"
              >
                <RotateCw className="h-4 w-4" /> Tải lại trang (Reload)
              </Button>
              <Button 
                variant="outline" 
                onClick={this.handleCopy}
                className="flex items-center gap-2 rounded-xl"
              >
                <Copy className="h-4 w-4" /> Sao chép lỗi (Copy Error)
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
