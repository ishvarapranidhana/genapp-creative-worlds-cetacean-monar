
import React from 'react';
import { render, screen } from '@testing-library/react';
import ThreeCanvas from './ThreeCanvas';
import { TEST_WORLD_CONFIG } from '@/lib/world-config.test';

describe('ThreeCanvas Frontend Render Test', () => {
  it('should render the canvas element without crashing', () => {
    // Render the component with the consistent test configuration
    render(<ThreeCanvas config={TEST_WORLD_CONFIG} />);

    // The ThreeCanvas component creates a div that contains the canvas.
    // We check for the container div, and we can infer the canvas is there from our mock.
    const canvasContainer = screen.getByRole('tabpanel', {hidden: true});
    expect(canvasContainer).toBeInTheDocument();
    
    // Check if the canvas element is a child of the container
    const canvasElement = canvasContainer.querySelector('canvas');
    expect(canvasElement).toBeInTheDocument();
  });
});
