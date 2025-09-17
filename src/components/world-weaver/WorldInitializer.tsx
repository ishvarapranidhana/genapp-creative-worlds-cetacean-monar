
"use client";

import { useEffect } from 'react';
import { useWorldState } from '../../stores/useWorldState';

export const WorldInitializer = () => {
  const { configuration, generateNewWorld } = useWorldState();

  useEffect(() => {
    if (!configuration) {
      generateNewWorld(true); // Pass true for initial load
    }
  }, [configuration, generateNewWorld]);

  return null; // This component does not render anything
};
