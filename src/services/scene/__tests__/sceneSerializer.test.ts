import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { serializeScene, parseSceneFile, instantiateScene } from '../sceneSerializer';
import type { SceneObjectData } from '../sceneSerializer';

describe('sceneSerializer', () => {
  const object: SceneObjectData = {
    id: 'object_1',
    type: 'sphere',
    position: [1, 2, 3],
    rotation: [0, 0.5, 0],
    scale: [2, 2, 2],
  };

  it('round-trips objects and geometries', () => {
    const geometry = new THREE.IcosahedronGeometry(1, 1);
    const scene = serializeScene([object], { [object.id]: geometry }, { name: 'Test', description: '' });

    const parsed = parseSceneFile(JSON.stringify(scene));
    const { objects, geometries } = instantiateScene(parsed);

    expect(objects).toEqual([object]);
    expect(geometries[object.id].getAttribute('position').count).toBe(geometry.getAttribute('position').count);
  });

  it('fills missing metadata with defaults', () => {
    const parsed = parseSceneFile(JSON.stringify({ version: 1, objects: [] }));
    expect(parsed.metadata.name).toBe('Untitled scene');
  });

  it('creates a geometry for objects saved without mesh', () => {
    const parsed = parseSceneFile(JSON.stringify({ version: 1, objects: [object] }));
    const { geometries } = instantiateScene(parsed);
    expect(geometries[object.id].getAttribute('position').count).toBeGreaterThan(0);
  });

  it('rejects newer file versions', () => {
    expect(() => parseSceneFile(JSON.stringify({ version: 99 }))).toThrow();
  });
});
