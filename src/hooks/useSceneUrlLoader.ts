import { useEffect } from 'react';
import type { SceneFile } from '../services/scene/sceneSerializer';

/**
 * Encode a scene so that it fits in the URL hash.
 * Geometries are stripped to keep links short: only primitives are shared.
 */
export function encodeSceneForUrl(scene: SceneFile): string {
  const lightScene = {
    version: scene.version,
    metadata: scene.metadata,
    objects: scene.objects.map(obj => ({
      id: obj.id,
      type: obj.type,
      position: obj.position,
      rotation: obj.rotation,
      scale: obj.scale,
    })),
  };
  return btoa(JSON.stringify(lightScene));
}

export function buildShareUrl(scene: SceneFile): string {
  const url = new URL(window.location.href);
  url.hash = `scene=${encodeSceneForUrl(scene)}`;
  return url.toString();
}

/**
 * Load a scene from the URL hash, either inline (`#scene=<base64>`)
 * or from a remote file (`#scene-url=<url>`).
 */
export function useSceneUrlLoader(onLoad: (json: string) => void) {
  useEffect(() => {
    const loadFromHash = async () => {
      const params = new URLSearchParams(window.location.hash.slice(1));
      const inlineScene = params.get('scene');
      const remoteScene = params.get('scene-url');

      if (inlineScene) {
        onLoad(atob(inlineScene));
      } else if (remoteScene) {
        const response = await fetch(remoteScene);
        onLoad(await response.text());
      }
    };

    loadFromHash();
    window.addEventListener('hashchange', loadFromHash);
  }, [onLoad]);
}
