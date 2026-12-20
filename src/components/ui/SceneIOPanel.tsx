import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { serializeScene } from '../../services/scene/sceneSerializer';
import type { SceneMetadata, SceneObjectData } from '../../services/scene/sceneSerializer';
import { buildShareUrl } from '../../hooks/useSceneUrlLoader';

interface SceneIOPanelProps {
  objects: SceneObjectData[];
  objectGeometries: Record<string, THREE.BufferGeometry>;
  metadata: SceneMetadata;
  onMetadataChange: (metadata: SceneMetadata) => void;
  onSceneFileLoaded: (json: string) => void;
}

/**
 * Lightweight formatting for scene descriptions: **bold**, [links](url) and line breaks.
 */
function formatDescription(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank" style="color:#6cf">$1</a>')
    .replace(/\n/g, '<br/>');
}

export function SceneIOPanel({
  objects,
  objectGeometries,
  metadata,
  onMetadataChange,
  onSceneFileLoaded,
}: SceneIOPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [fileName, setFileName] = useState('scene.json');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    setFileName(`${metadata.name.trim().toLowerCase().replace(/\s+/g, '-') || 'scene'}.json`);
  }, [metadata.name]);

  const handleExport = () => {
    setIsExporting(true);
    const scene = serializeScene(objects, objectGeometries, metadata);
    const blob = new Blob([JSON.stringify(scene)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    setIsExporting(false);
    setStatusMessage(`Exported ${objects.length} object(s)`);
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      onSceneFileLoaded(reader.result as string);
      setStatusMessage(`Loaded ${file.name}`);
    };
    reader.readAsText(file);
  };

  const handleShare = () => {
    const scene = {
      version: 1,
      metadata,
      objects: objects.map(obj => ({ ...obj })),
    };
    const shareUrl = buildShareUrl(scene);
    navigator.clipboard.writeText(shareUrl);
    setStatusMessage('Share link copied to clipboard');
  };

  return (
    <div style={{
      position: 'absolute',
      bottom: 180,
      right: 20,
      width: 260,
      backgroundColor: 'rgba(0,0,0,0.8)',
      color: 'white',
      padding: '12px',
      borderRadius: '8px',
      fontFamily: 'monospace',
      fontSize: '12px',
      zIndex: 100,
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
    }}>
      <strong>Scene</strong>

      <input
        type="text"
        value={metadata.name}
        onChange={e => onMetadataChange({ ...metadata, name: e.target.value })}
        placeholder="Scene name"
        style={{
          padding: '6px',
          backgroundColor: '#2a2a2a',
          border: '1px solid #444',
          borderRadius: '4px',
          color: 'white',
          fontFamily: 'monospace',
        }}
      />

      <textarea
        value={metadata.description}
        onChange={e => onMetadataChange({ ...metadata, description: e.target.value })}
        placeholder="Description (**bold**, [link](url))"
        rows={3}
        style={{
          padding: '6px',
          backgroundColor: '#2a2a2a',
          border: '1px solid #444',
          borderRadius: '4px',
          color: 'white',
          fontFamily: 'monospace',
          resize: 'vertical',
        }}
      />

      {metadata.description && (
        <div
          style={{ color: '#ccc', lineHeight: 1.4 }}
          dangerouslySetInnerHTML={{ __html: formatDescription(metadata.description) }}
        />
      )}

      <div style={{ display: 'flex', gap: '6px' }}>
        <button
          onClick={handleExport}
          disabled={isExporting}
          style={{
            flex: 1,
            padding: '8px',
            backgroundColor: '#4a4a4a',
            border: 'none',
            borderRadius: '4px',
            color: 'white',
            cursor: 'pointer',
            fontFamily: 'monospace',
            fontSize: '12px',
          }}
        >
          Export
        </button>
        <button
          onClick={() => fileInputRef.current?.click()}
          style={{
            flex: 1,
            padding: '8px',
            backgroundColor: '#4a4a4a',
            border: 'none',
            borderRadius: '4px',
            color: 'white',
            cursor: 'pointer',
            fontFamily: 'monospace',
            fontSize: '12px',
          }}
        >
          Import
        </button>
        <button
          onClick={handleShare}
          style={{
            flex: 1,
            padding: '8px',
            backgroundColor: '#4a4a4a',
            border: 'none',
            borderRadius: '4px',
            color: 'white',
            cursor: 'pointer',
            fontFamily: 'monospace',
            fontSize: '12px',
          }}
        >
          Share
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleImport}
        style={{ display: 'none' }}
      />

      {statusMessage && <div style={{ color: '#8f8' }}>{statusMessage}</div>}
    </div>
  );
}
