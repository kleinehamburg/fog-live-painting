export function positionLenses({ count, rotation = 0, radiusX, radiusY, centerX, centerY }) {
  return Array.from({ length: count }, (_, index) => {
    const angle = ((index / count) * 360 + rotation) % 360;
    const radians = angle * Math.PI / 180;
    return { index, angle, x: centerX + Math.cos(radians) * radiusX, y: centerY + Math.sin(radians) * radiusY };
  });
}
