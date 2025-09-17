
"use client";

import React, { useEffect, Component, ErrorInfo } from 'react';
import { Scene3D } from '../components/world-weaver/Scene3D';
import { ConfigPanel } from '../components/world-weaver/ConfigPanel';
import { DebugPanel } from '../components/world-weaver/DebugPanel';
import { useWorldState } from '../stores/useWorldState';
import '@fontsource/inter';
import { Progress } from '@/components/ui/progress';
import { CommanderChat } from '@/components/world-weaver/CommanderChat';

function LoadingScreen({ message, counter }: { message: string, counter?: string }) {
  const [progress, setProgress] = React.useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 95) {
          clearInterval(interval);
          return 95;
        }
        return prev + 5;
      });
    }, 200);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center text-white">
      <div className="w-1/3 text-center">
        <div className="text-xl mb-2">{message}</div>
        {counter && <div className="text-lg text-gray-300 mb-4">{counter}</div>}
        <Progress value={progress} className="w-full" />
      </div>
    </div>
  );
}

class ErrorBoundary extends Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    useWorldState.getState().logUiError(error.message, {
      componentStack: errorInfo.componentStack,
      error,
    });
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      // You can render any custom fallback UI
      return null;
    }

    return this.props.children;
  }
}

function App() {
  const { isConfigPanelOpen, toggleConfigPanel, isGenerating, generationProgress, isLoaded, generateNewWorld, logUiError } = useWorldState();

  useEffect(() => {
    // This effect runs once on mount to trigger the initial world generation.
    if (!isLoaded && !isGenerating) {
      generateNewWorld();
    }
  
    // Global error handlers
    const handleGlobalError = (event: ErrorEvent) => {
      logUiError(event.message, { filename: event.filename, lineno: event.lineno, colno: event.colno, error: event.error });
    };
  
    const handlePromiseRejection = (event: PromiseRejectionEvent) => {
      logUiError('Unhandled promise rejection', { reason: event.reason });
    };
  
    window.addEventListener('error', handleGlobalError);
    window.addEventListener('unhandledrejection', handlePromiseRejection);

    // Send a request to the webhook when the app loads
    const sendWebhook = async () => {
      try {
        await fetch('/api/webhook', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            event: 'app_loaded',
            timestamp: new Date().toISOString(),
          }),
        });
      } catch (error) {
        console.error('Failed to send webhook on app load:', error);
        logUiError('Failed to send webhook on app load', { error });
      }
    };

    sendWebhook();
    
    return () => {
      window.removeEventListener('error', handleGlobalError);
      window.removeEventListener('unhandledrejection', handlePromiseRejection);
    };
  }, []);


  if (!isLoaded) {
    const message = isGenerating 
      ? 'Generating World...' 
      : 'Initializing Scene...';
    return (
      <LoadingScreen 
          message={message} 
          counter={isGenerating ? generationProgress || undefined : undefined}
      />
    );
  }

  return (
    <>
      <div className="w-full h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 relative overflow-hidden">
        {/* 3D Scene */}
        <Scene3D />
        
        {/* Configuration Panel */}
        <ConfigPanel />
        
        {/* Debug Panels */}
        <DebugPanel />
        
        {/* Commander Chat */}
        <CommanderChat />

        {/* Panel Toggle Button (when collapsed) */}
        {!isConfigPanelOpen && (
          <button
            onClick={toggleConfigPanel}
            className="fixed top-4 left-4 z-50 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg p-3 text-white hover:bg-white/20 transition-all"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
        )}
        
        {/* Instructions overlay */}
        <div className="fixed bottom-4 right-4 bg-black/20 backdrop-blur-sm border border-white/20 rounded-lg p-4 text-white text-sm max-w-xs z-30">
          <h3 className="font-semibold mb-2">Controls:</h3>
          <ul className="space-y-1 text-xs">
            <li>• Mouse: Rotate camera</li>
            <li>• Scroll: Zoom in/out</li>
            <li>• Right-click + drag: Pan</li>
            <li>• Click objects: Select</li>
          </ul>
        </div>
      </div>
    </>
  );
}

const AppWrapper = () => (
    <ErrorBoundary>
        <App />
    </ErrorBoundary>
);

export default AppWrapper;
