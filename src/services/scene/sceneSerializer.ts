import * as THREE from 'three';
import type { PrimitiveType } from '../../types';

export const SCENE_FILE_VERSION = 1;

export interface SceneObjectData {
  id: string;
  type: PrimitiveType;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
}

export interface SceneMetadata {
  name: string;
  description: string;
}

interface SerializedGeometry {
  positions: number[];
  indices?: number[];
}

export interface SerializedSceneObject extends SceneObjectData {
  geometry?: SerializedGeometry;
}

export interface SceneFile {
  version: number;
  metadata: SceneMetadata;
  objects: SerializedSceneObject[];
}

const DEFAULT_SCENE: SceneFile = {
  version: SCENE_FILE_VERSION,
  metadata: {
    name: 'Untitled scene',
    description: '',
  },
  objects: [],
};

const POSITION_PRECISION = 10000;

function roundValue(value: number): number {
  return Math.round(value * POSITION_PRECISION) / POSITION_PRECISION;
}

function serializeGeometry(geometry: THREE.BufferGeometry): SerializedGeometry {
  const position = geometry.getAttribute('position');
  const positions: number[] = [];
  for (let i = 0; i < position.count; i++) {
    positions.push(roundValue(position.getX(i)), roundValue(position.getY(i)), roundValue(position.getZ(i)));
  }

  const serialized: SerializedGeometry = { positions };
  if (geometry.index) {
    serialized.indices = Array.from(geometry.index.array);
  }
  return serialized;
}

/**
 * Build a scene file from the current editor state.
 */
export function serializeScene(
  objects: SceneObjectData[],
  geometries: Record<string, THREE.BufferGeometry>,
  metadata: SceneMetadata
): SceneFile {
  return {
    version: SCENE_FILE_VERSION,
    metadata,
    objects: objects.map(obj => ({
      id: obj.id,
      type: obj.type,
      position: obj.position,
      rotation: obj.rotation,
      scale: obj.scale,
      geometry: geometries[obj.id] ? serializeGeometry(geometries[obj.id]) : undefined,
    })),
  };
}

/**
 * Recursively copy the values of `source` into `target`, so that a scene file
 * written by an older version still gets the default values for missing keys.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mergeDefaults(target: any, source: any): any {
  for (const key in source) {
    const value = source[key];
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      if (!target[key]) {
        target[key] = {};
      }
      mergeDefaults(target[key], value);
    } else {
      target[key] = value;
    }
  }
  return target;
}

/**
 * Parse the content of a scene file (JSON).
 */
export function parseSceneFile(json: string): SceneFile {
  const raw = JSON.parse(json);
  const scene = mergeDefaults(structuredClone(DEFAULT_SCENE), raw) as SceneFile;

  if (scene.version > SCENE_FILE_VERSION) {
    throw new Error(`Unsupported scene file version: ${scene.version}`);
  }

  return scene;
}

function buildGeometry(data: SerializedGeometry): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.Float32BufferAttribute(data.positions, 3);
  position.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', position);

  if (data.indices) {
    geometry.setIndex(data.indices);
  }

  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Geometry used when a scene file does not contain the mesh of an object
 * (for instance a scene shared by link).
 */
function createFallbackGeometry(type: PrimitiveType): THREE.BufferGeometry {
  let geometry: THREE.BufferGeometry;
  switch (type) {
    case 'sphere':
      geometry = new THREE.IcosahedronGeometry(1, 5);
      break;
    case 'cube':
      geometry = new THREE.BoxGeometry(1, 1, 1, 10, 10, 10);
      break;
    case 'cylinder':
      geometry = new THREE.CylinderGeometry(0.5, 0.5, 1, 32, 10);
      break;
    case 'cone':
      geometry = new THREE.ConeGeometry(0.5, 1, 32, 10);
      break;
    case 'torus':
      geometry = new THREE.TorusGeometry(0.5, 0.2, 16, 48);
      break;
    default:
      geometry = new THREE.IcosahedronGeometry(1, 5);
  }
  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  position.setUsage(THREE.DynamicDrawUsage);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Turn a parsed scene file into editor state.
 */
export function instantiateScene(scene: SceneFile): {
  objects: SceneObjectData[];
  geometries: Record<string, THREE.BufferGeometry>;
} {
  const objects: SceneObjectData[] = [];
  const geometries: Record<string, THREE.BufferGeometry> = {};

  for (const obj of scene.objects) {
    objects.push({
      id: obj.id,
      type: obj.type,
      position: obj.position,
      rotation: obj.rotation,
      scale: obj.scale,
    });
    geometries[obj.id] = obj.geometry ? buildGeometry(obj.geometry) : createFallbackGeometry(obj.type);
  }

  return { objects, geometries };
}
