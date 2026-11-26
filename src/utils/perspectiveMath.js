export const WORLD_CONFIG = {
  roadHalfWidth: 260,
  sidewalkWidth: 150,
  horizonRatio: 0.36,
  focalLength: 420,
  minDepth: 12,
  maxDepth: 1600,
  taconDistance: 1250,
};

export function getHorizonY(viewportHeight, horizonRatio = WORLD_CONFIG.horizonRatio) {
  return viewportHeight * horizonRatio;
}

export function projectToScreen({
  worldX,
  worldY = 0,
  worldZ,
  viewportWidth,
  viewportHeight,
  horizonOffsetX = 0,
  focalLength = WORLD_CONFIG.focalLength,
  horizonRatio = WORLD_CONFIG.horizonRatio,
}) {
  const clampedZ = Math.max(worldZ, WORLD_CONFIG.minDepth);
  const scale = focalLength / clampedZ;
  const horizonY = getHorizonY(viewportHeight, horizonRatio);
  const vanishX = viewportWidth * 0.5 + horizonOffsetX;

  const screenX = vanishX + worldX * scale;
  const screenY = horizonY + worldY * scale;
  const visible = worldZ > WORLD_CONFIG.minDepth && worldZ <= WORLD_CONFIG.maxDepth;

  return {
    screenX,
    screenY,
    scale,
    visible,
  };
}

export function getRoadBoundsAtZ(worldZ, viewportWidth, viewportHeight, horizonOffsetX = 0) {
  const roadLeftWorld = -WORLD_CONFIG.roadHalfWidth;
  const roadRightWorld = WORLD_CONFIG.roadHalfWidth;
  const sidewalkLeftWorld = roadLeftWorld - WORLD_CONFIG.sidewalkWidth;
  const sidewalkRightWorld = roadRightWorld + WORLD_CONFIG.sidewalkWidth;

  const roadLeft = projectToScreen({
    worldX: roadLeftWorld,
    worldY: 0,
    worldZ,
    viewportWidth,
    viewportHeight,
    horizonOffsetX,
  });

  const roadRight = projectToScreen({
    worldX: roadRightWorld,
    worldY: 0,
    worldZ,
    viewportWidth,
    viewportHeight,
    horizonOffsetX,
  });

  const sidewalkLeft = projectToScreen({
    worldX: sidewalkLeftWorld,
    worldY: 0,
    worldZ,
    viewportWidth,
    viewportHeight,
    horizonOffsetX,
  });

  const sidewalkRight = projectToScreen({
    worldX: sidewalkRightWorld,
    worldY: 0,
    worldZ,
    viewportWidth,
    viewportHeight,
    horizonOffsetX,
  });

  return {
    groundY: roadLeft.screenY,
    scale: roadLeft.scale,
    roadLeftX: roadLeft.screenX,
    roadRightX: roadRight.screenX,
    roadWidth: roadRight.screenX - roadLeft.screenX,
    sidewalkLeftX: sidewalkLeft.screenX,
    sidewalkRightX: sidewalkRight.screenX,
  };
}

export function lerp(start, end, t) {
  return start + (end - start) * t;
}