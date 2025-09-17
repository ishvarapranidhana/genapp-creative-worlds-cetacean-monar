
"use client";

import { useEffect, useRef } from 'react';
import { useWorldState } from '../../stores/useWorldState';

export const WorldInitializer = () => {
  const { generateNewWorld } = useWorldState();
  const initialized = useRef(false);

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      generateNewWorld(true);
    }
  }, [generateNewWorld]);

  return null; // This component does not render anything
};
