/**
 * @jest-environment node
 */
import packageJson from '../../package.json';

describe('Dependency Version Coherence', () => {
  const { dependencies, devDependencies } = packageJson;

  it('should have consistent React versions', () => {
    const reactVersion = dependencies.react;
    const reactDomVersion = dependencies['react-dom'];
    const typesReactVersion = devDependencies['@types/react'];
    const typesReactDomVersion = devDependencies['@types/react-dom'];

    // All should be based on React 18
    expect(reactVersion).toMatch(/^18\./);
    expect(reactDomVersion).toMatch(/^18\./);
    expect(typesReactVersion).toMatch(/^18\./);
    expect(typesReactDomVersion).toMatch(/^18\./);
  });

  it('should have consistent Three.js ecosystem versions', () => {
    const threeFiberVersion = dependencies['@react-three/fiber'];
    const dreiVersion = dependencies['@react-three/drei'];

    // Based on recent compatibility for React 18
    expect(threeFiberVersion).toMatch(/^8\./);
    expect(dreiVersion).toMatch(/^9\./);
  });

  it('should have compatible zustand version', () => {
    const zustandVersion = dependencies.zustand;
    expect(zustandVersion).toMatch(/^4\./);
  });
});
