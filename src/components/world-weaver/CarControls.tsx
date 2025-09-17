
"use client";

import React, { useEffect } from 'react';
import { useWorldState } from '@/stores/useWorldState';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const CarControls: React.FC = () => {
  const { isManualCarControl, setCarControl, stopManualCarControl } = useWorldState();

  const handlePointerDown = (key: 'forward' | 'backward' | 'left' | 'right') => {
    setCarControl(key, true);
  };

  const handlePointerUp = (key: 'forward' | 'backward' | 'left' | 'right') => {
    setCarControl(key, false);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'w':
        case 'ArrowUp':
          setCarControl('forward', true);
          break;
        case 's':
        case 'ArrowDown':
          setCarControl('backward', true);
          break;
        case 'a':
        case 'ArrowLeft':
          setCarControl('left', true);
          break;
        case 'd':
        case 'ArrowRight':
          setCarControl('right', true);
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'w':
        case 'ArrowUp':
          setCarControl('forward', false);
          break;
        case 's':
        case 'ArrowDown':
          setCarControl('backward', false);
          break;
        case 'a':
        case 'ArrowLeft':
          setCarControl('left', false);
          break;
        case 'd':
        case 'ArrowRight':
          setCarControl('right', false);
          break;
        case 'Escape':
          stopManualCarControl();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
       // Reset controls on dismount
       setCarControl('forward', false);
       setCarControl('backward', false);
       setCarControl('left', false);
       setCarControl('right', false);
    };
  }, [setCarControl, stopManualCarControl]);

  if (!isManualCarControl) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 p-2 bg-black/30 backdrop-blur-sm rounded-xl">
      {/* Left/Right */}
      <div className="flex gap-2">
        <Button
          size="icon"
          variant="outline"
          className="w-16 h-16 bg-white/10 border-white/20 text-white hover:bg-white/20"
          onPointerDown={() => handlePointerDown('left')}
          onPointerUp={() => handlePointerUp('left')}
          onPointerLeave={() => handlePointerUp('left')}
        >
          <ArrowLeft className="w-8 h-8" />
        </Button>
        <Button
          size="icon"
          variant="outline"
          className="w-16 h-16 bg-white/10 border-white/20 text-white hover:bg-white/20"
          onPointerDown={() => handlePointerDown('right')}
          onPointerUp={() => handlePointerUp('right')}
          onPointerLeave={() => handlePointerUp('right')}
        >
          <ArrowRight className="w-8 h-8" />
        </Button>
      </div>

      {/* Spacer */}
      <div className="w-12 h-16"></div>

      {/* Up/Down */}
      <div className="flex gap-2">
         <Button
          size="icon"
          variant="outline"
          className="w-16 h-16 bg-white/10 border-white/20 text-white hover:bg-white/20"
          onPointerDown={() => handlePointerDown('backward')}
          onPointerUp={() => handlePointerUp('backward')}
          onPointerLeave={() => handlePointerUp('backward')}
        >
          <ArrowDown className="w-8 h-8" />
        </Button>
        <Button
          size="icon"
          variant="outline"
          className="w-16 h-16 bg-white/10 border-white/20 text-white hover:bg-white/20"
          onPointerDown={() => handlePointerDown('forward')}
          onPointerUp={() => handlePointerUp('forward')}
          onPointerLeave={() => handlePointerUp('forward')}
        >
          <ArrowUp className="w-8 h-8" />
        </Button>
      </div>
    </div>
  );
};
