export const VIEWPORT = { width: 1920, height: 1080 };

export function projectPoint(point, camera, viewport = VIEWPORT) {
  const cos = Math.cos(camera.yaw);
  const sin = Math.sin(camera.yaw);
  const x = point.x * cos - point.z * sin;
  const z = point.x * sin + point.z * cos;
  const perspective = Math.max(0.58, Math.min(1.55, 1 + z / 1400));
  return {
    x: viewport.width / 2 + camera.offsetX + x * camera.zoom * perspective,
    y: viewport.height / 2 + camera.offsetY
      + (z * Math.cos(camera.pitch) - point.y * Math.sin(camera.pitch)) * camera.zoom * perspective,
    depth: z
  };
}

export function projectPolygon(points, camera, viewport) {
  return points.map((point) => projectPoint(point, camera, viewport));
}

export function averageDepth(points) {
  if (!points.length) return 0;
  return points.reduce((sum, point) => sum + (point.depth ?? point.z ?? 0), 0) / points.length;
}
