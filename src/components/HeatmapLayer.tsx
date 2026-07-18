import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import { CivicIssue } from '../types';

interface HeatmapLayerProps {
  issues: CivicIssue[];
  visible: boolean;
}

export default function HeatmapLayer({ issues, visible }: HeatmapLayerProps) {
  const map = useMap();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !visible) {
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    const update = () => {
      const size = map.getSize();
      canvas.width = size.x;
      canvas.height = size.y;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, size.x, size.y);

      // Set global composite operation to 'lighter' for a beautiful merging glow effect!
      ctx.globalCompositeOperation = 'lighter';

      issues.forEach((issue) => {
        const upvotes = issue.upvotes || 0;
        
        // Define dynamic base radius based on issue upvote volume
        const zoom = map.getZoom();
        const baseRadius = Math.min(65, Math.max(18, 14 + upvotes * 0.35));
        
        // Scale the radius with the map's zoom level for visual consistency
        const scaleFactor = Math.pow(1.22, zoom - 8);
        const radius = Math.min(180, Math.max(12, baseRadius * scaleFactor));

        try {
          // Map latitude/longitude to direct pixel coordinates of the map container
          const point = map.latLngToContainerPoint([issue.latitude, issue.longitude]);

          // Draw a soft glowing radial gradient
          const gradient = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius);

          const isResolved = issue.status === 'Resolved';
          const intensity = isResolved ? 0.10 : Math.min(0.85, 0.45 + (upvotes / 250));

          if (isResolved) {
            // Calm greenish-blue for resolved areas
            gradient.addColorStop(0, `rgba(16, 185, 129, ${intensity})`);
            gradient.addColorStop(0.4, `rgba(52, 211, 153, ${intensity * 0.45})`);
            gradient.addColorStop(1, 'rgba(52, 211, 153, 0)');
          } else {
            // Fiery orange-red hotspot for active issues
            gradient.addColorStop(0, `rgba(239, 68, 68, ${intensity})`); // Bright Hotspot Center
            gradient.addColorStop(0.3, `rgba(249, 115, 22, ${intensity * 0.70})`); // Warm Orange
            gradient.addColorStop(0.65, `rgba(234, 179, 8, ${intensity * 0.30})`); // Golden Yellow glow
            gradient.addColorStop(1, 'rgba(234, 179, 8, 0)'); // Fade-out
          }

          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
          ctx.fill();
        } catch (e) {
          // Safeguard against coordinate mapping out-of-bound errors
          console.debug("Failed mapping point on viewport", e);
        }
      });
    };

    // Attach high frequency Leaflet viewport changes
    map.on('move zoom viewreset resize', update);
    update();

    return () => {
      map.off('move zoom viewreset resize', update);
    };
  }, [map, issues, visible]);

  if (!visible) return null;

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 pointer-events-none z-[450] w-full h-full"
      style={{ mixBlendMode: 'screen' }}
    />
  );
}
