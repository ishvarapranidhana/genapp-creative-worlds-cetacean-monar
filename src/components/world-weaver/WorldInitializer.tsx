
"use client";

import { useEffect, useRef } from 'react';
import { useWorldState } from '../../stores/useWorldState';

export const WorldInitializer = () => {
  const { configuration, generateNewWorld } = useWorldState();
  const initialized = useRef(false);

  useEffect(() => {
    if (!configuration && !initialized.current) {
      initialized.current = true;
      generateNewWorld(true); // Pass true for initial load
    }
  }, [configuration, generateNewWorld]);

  return null; // This component does not render anything
};
