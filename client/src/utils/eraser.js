function distanceToSegment(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const position = lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
  return Math.hypot(point.x - (start.x + position * dx), point.y - (start.y + position * dy));
}

function isNearSegments(point, segments, tolerance) {
  return segments.some(([start, end]) => distanceToSegment(point, start, end) <= tolerance);
}

function isInside(point, x, y, width, height) {
  return point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;
}

export function isPointNearElement(point, element, tolerance = 8) {
  if (element.type === 'pencil' && element.points?.length > 1) {
    const segments = element.points.slice(1).map((end, index) => [element.points[index], end]);
    return isNearSegments(point, segments, tolerance + (element.strokeWidth || 3) / 2);
  }

  if (['line', 'arrow'].includes(element.type) && element.start && element.end) {
    return distanceToSegment(point, element.start, element.end) <= tolerance + (element.strokeWidth || 3) / 2;
  }

  if (element.type === 'rect' && element.start && element.end) {
    const left = Math.min(element.start.x, element.end.x);
    const right = Math.max(element.start.x, element.end.x);
    const top = Math.min(element.start.y, element.end.y);
    const bottom = Math.max(element.start.y, element.end.y);
    const corners = [
      { x: left, y: top },
      { x: right, y: top },
      { x: right, y: bottom },
      { x: left, y: bottom },
    ];
    const segments = corners.map((corner, index) => [corner, corners[(index + 1) % corners.length]]);
    return isNearSegments(point, segments, tolerance + (element.strokeWidth || 3) / 2);
  }

  if (element.type === 'circle' && element.start && element.end) {
    const center = { x: (element.start.x + element.end.x) / 2, y: (element.start.y + element.end.y) / 2 };
    const radiusX = Math.abs(element.end.x - element.start.x) / 2;
    const radiusY = Math.abs(element.end.y - element.start.y) / 2;
    const segments = [];
    const sampleCount = 48;
    for (let index = 0; index < sampleCount; index++) {
      const startAngle = (index / sampleCount) * Math.PI * 2;
      const endAngle = ((index + 1) / sampleCount) * Math.PI * 2;
      segments.push([
        { x: center.x + radiusX * Math.cos(startAngle), y: center.y + radiusY * Math.sin(startAngle) },
        { x: center.x + radiusX * Math.cos(endAngle), y: center.y + radiusY * Math.sin(endAngle) },
      ]);
    }
    return isNearSegments(point, segments, tolerance + (element.strokeWidth || 3) / 2);
  }

  if (element.type === 'note') {
    return isInside(point, element.x, element.y, element.width || 150, element.height || 150);
  }

  if (element.type === 'text') {
    const width = Math.max(80, String(element.text || '').length * 9);
    return isInside(point, element.x, element.y, width, 28);
  }

  return false;
}
