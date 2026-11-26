import { useEffect, useRef } from 'react';
import {
  WORLD_CONFIG,
  getHorizonY,
  getRoadBoundsAtZ,
  projectToScreen,
} from '../utils/perspectiveMath';
import { soundEffects } from '../utils/soundEffects';

const BUILDING_PALETTE = [
  '#FF7A59',
  '#4EA8DE',
  '#FFD166',
  '#9B5DE5',
  '#06D6A0',
  '#F15BB5',
];

function createBuildings() {
  const list = [];
  const stepZ = 190;
  for (let i = 0; i < 8; i += 1) {
    const z = 140 + i * stepZ;
    list.push({
      id: `L-${i}`,
      side: 'left',
      z,
      width: 145 + (i % 3) * 25,
      height: 210 + (i % 4) * 45,
      color: BUILDING_PALETTE[i % BUILDING_PALETTE.length],
      accent: BUILDING_PALETTE[(i + 2) % BUILDING_PALETTE.length],
    });
    list.push({
      id: `R-${i}`,
      side: 'right',
      z,
      width: 145 + ((i + 1) % 3) * 25,
      height: 205 + ((i + 2) % 4) * 45,
      color: BUILDING_PALETTE[(i + 3) % BUILDING_PALETTE.length],
      accent: BUILDING_PALETTE[(i + 1) % BUILDING_PALETTE.length],
    });
  }
  return list;
}

function createNpcs() {
  return [
    {
      id: 'npc-1',
      x: -335,
      z: 240,
      baseX: -335,
      shirtColor: '#2EC4B6',
      hairColor: '#2B2D42',
      hasHair: true,
      moving: true,
      dir: 1,
      phase: 0.4,
    },
    {
      id: 'npc-2',
      x: 335,
      z: 420,
      baseX: 335,
      shirtColor: '#FFBE0B',
      hairColor: '#3D2314',
      hasHair: false,
      moving: false,
      dir: 1,
      phase: 1.7,
    },
    {
      id: 'npc-3',
      x: -330,
      z: 690,
      baseX: -330,
      shirtColor: '#FB5607',
      hairColor: '#1D1E2C',
      hasHair: true,
      moving: true,
      dir: -1,
      phase: 2.9,
    },
  ];
}

function createInitialWorldState() {
  return {
    playerX: 0,
    playerZ: 75,
    playerYaw: 0,
    walkCycle: 0,
    isWalking: false,
    carX: 55,
    carZ: 235,
    carSpeed: 0,
    luciaInCar: false,
    buildings: createBuildings(),
    npcs: createNpcs(),
    enteredFired: false,
  };
}

export default function GameCanvas({
  phase,
  resetSignal,
  controlsRef,
  onCanEnterCarChange,
  onBoardCar,
  onReachTacon,
}) {
  const canvasRef = useRef(null);
  const worldRef = useRef(createInitialWorldState());
  const phaseRef = useRef(phase);
  const canEnterRef = useRef(false);

  phaseRef.current = phase;

  useEffect(() => {
    worldRef.current = createInitialWorldState();
    canEnterRef.current = false;
    onCanEnterCarChange?.(false);
  }, [resetSignal, onCanEnterCarChange]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = null;
    let lastTime = performance.now();

    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      const width = parent ? parent.clientWidth : window.innerWidth;
      const height = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const drawStickCharacter = ({
      screenX,
      groundY,
      scale,
      shirtColor,
      pantsColor = '#1E293B',
      skinColor = '#F4C095',
      hasHair = false,
      hairColor = '#2B1B17',
      walkPhase = 0,
      isBackView = true,
      label = '',
    }) => {
      const s = Math.max(0.22, Math.min(scale * 1.45, 2.2));
      const headRadius = 13 * s;
      const torsoTop = groundY - 56 * s;
      const torsoBottom = groundY - 26 * s;
      const legSwing = Math.sin(walkPhase) * 9 * s;
      const armSwing = Math.cos(walkPhase) * 8 * s;

      // Sombra suave en el suelo
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.beginPath();
      ctx.ellipse(screenX, groundY + 2 * s, 18 * s, 5.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Piernas minimalistas
      ctx.save();
      ctx.strokeStyle = pantsColor;
      ctx.lineWidth = Math.max(2.5, 4.5 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(screenX - 4 * s, torsoBottom);
      ctx.lineTo(screenX - 6 * s + legSwing, groundY);
      ctx.moveTo(screenX + 4 * s, torsoBottom);
      ctx.lineTo(screenX + 6 * s - legSwing, groundY);
      ctx.stroke();

      // Brazos minimalistas
      ctx.strokeStyle = skinColor;
      ctx.lineWidth = Math.max(2.2, 4 * s);
      ctx.beginPath();
      ctx.moveTo(screenX - 8 * s, torsoTop + 5 * s);
      ctx.lineTo(screenX - 13 * s - armSwing, torsoBottom - 2 * s);
      ctx.moveTo(screenX + 8 * s, torsoTop + 5 * s);
      ctx.lineTo(screenX + 13 * s + armSwing, torsoBottom - 2 * s);
      ctx.stroke();

      // Torso estilizado
      ctx.strokeStyle = shirtColor;
      ctx.lineWidth = Math.max(3.5, 7 * s);
      ctx.beginPath();
      ctx.moveTo(screenX, torsoTop);
      ctx.lineTo(screenX, torsoBottom);
      ctx.stroke();

      // Cabeza circular
      const headCenterY = torsoTop - headRadius - 2 * s;
      ctx.fillStyle = skinColor;
      ctx.beginPath();
      ctx.arc(screenX, headCenterY, headRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, 2 * s);
      ctx.strokeStyle = '#0F172A';
      ctx.stroke();

      // Cabello dibujado (Lucía o NPCs con cabello)
      if (hasHair) {
        ctx.fillStyle = hairColor;
        ctx.beginPath();
        ctx.arc(screenX, headCenterY - 1 * s, headRadius * 1.06, Math.PI * 0.9, Math.PI * 2.1);
        ctx.lineTo(screenX + headRadius * 1.05, headCenterY + headRadius * 0.75);
        ctx.lineTo(screenX - headRadius * 1.05, headCenterY + headRadius * 0.75);
        ctx.closePath();
        ctx.fill();
      } else if (!isBackView) {
        // Ojos simples cuando mira de frente
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(screenX - 4 * s, headCenterY, 1.8 * s, 0, Math.PI * 2);
        ctx.arc(screenX + 4 * s, headCenterY, 1.8 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      if (label && s > 0.45) {
        ctx.font = `700 ${Math.max(10, Math.round(11 * s))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillText(label, screenX, headCenterY - headRadius - 8 * s);
      }

      ctx.restore();
    };

    const drawCar = ({
      worldX,
      worldZ,
      viewportWidth,
      viewportHeight,
      horizonOffsetX,
      hasLucia,
      showMarker,
    }) => {
      const proj = projectToScreen({
        worldX,
        worldY: 0,
        worldZ,
        viewportWidth,
        viewportHeight,
        horizonOffsetX,
      });
      if (!proj.visible) return;

      const s = Math.max(0.25, Math.min(proj.scale * 1.55, 2.35));
      const { screenX, screenY: groundY } = proj;

      const bodyW = 76 * s;
      const bodyH = 26 * s;
      const cabinW = 50 * s;
      const cabinH = 18 * s;

      ctx.save();

      // Sombra bajo el carro
      ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
      ctx.beginPath();
      ctx.ellipse(screenX, groundY + 3 * s, bodyW * 0.62, 8 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cabina / techo minimalista
      const bodyTop = groundY - bodyH - 8 * s;
      const cabinTop = bodyTop - cabinH + 2 * s;
      ctx.fillStyle = '#E0F2FE';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = Math.max(1.5, 2 * s);
      ctx.beginPath();
      ctx.roundRect(screenX - cabinW * 0.5, cabinTop, cabinW, cabinH, 6 * s);
      ctx.fill();
      ctx.stroke();

      // Silueta de Jason y Lucía dentro del carro
      ctx.fillStyle = '#2563EB';
      ctx.beginPath();
      ctx.arc(screenX - 10 * s, cabinTop + cabinH * 0.52, 6 * s, 0, Math.PI * 2);
      ctx.fill();

      if (hasLucia) {
        ctx.fillStyle = '#EC4899';
        ctx.beginPath();
        ctx.arc(screenX + 10 * s, cabinTop + cabinH * 0.52, 6 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      // Carrocería deportiva minimalista
      ctx.fillStyle = '#FF3366';
      ctx.beginPath();
      ctx.roundRect(screenX - bodyW * 0.5, bodyTop, bodyW, bodyH, 8 * s);
      ctx.fill();
      ctx.stroke();

      // Luces traseras
      ctx.fillStyle = '#FF9EBB';
      ctx.fillRect(screenX - bodyW * 0.42, bodyTop + 6 * s, 12 * s, 6 * s);
      ctx.fillRect(screenX + bodyW * 0.42 - 12 * s, bodyTop + 6 * s, 12 * s, 6 * s);

      // Ruedas
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(screenX - bodyW * 0.3, groundY - 6 * s, 9 * s, 0, Math.PI * 2);
      ctx.arc(screenX + bodyW * 0.3, groundY - 6 * s, 9 * s, 0, Math.PI * 2);
      ctx.fill();

      // Marcador luminoso encima del carro
      if (showMarker) {
        const pulse = Math.sin(performance.now() * 0.007) * 4 * s;
        const markerY = cabinTop - 22 * s + pulse;
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = Math.max(1.5, 2 * s);
        ctx.beginPath();
        ctx.roundRect(screenX - 13 * s, markerY - 12 * s, 26 * s, 18 * s, 5 * s);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#0F172A';
        ctx.font = `800 ${Math.max(10, Math.round(11 * s))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('E', screenX, markerY + 1 * s);
      }

      ctx.restore();
    };

    const drawTaconDestination = ({
      taconZ,
      viewportWidth,
      viewportHeight,
      horizonOffsetX,
    }) => {
      const proj = projectToScreen({
        worldX: 0,
        worldY: 0,
        worldZ: Math.max(45, taconZ),
        viewportWidth,
        viewportHeight,
        horizonOffsetX,
      });

      const s = Math.max(0.22, Math.min(proj.scale * 1.35, 1.9));
      const { screenX, screenY: groundY } = proj;

      const buildingW = 240 * s;
      const buildingH = 155 * s;
      const topY = groundY - buildingH;

      ctx.save();

      // Edificio de El Tacón
      ctx.fillStyle = '#2B193D';
      ctx.strokeStyle = '#FF2A85';
      ctx.lineWidth = Math.max(2, 3 * s);
      ctx.beginPath();
      ctx.roundRect(screenX - buildingW * 0.5, topY, buildingW, buildingH, 10 * s);
      ctx.fill();
      ctx.stroke();

      // Puerta iluminada
      const doorW = 52 * s;
      const doorH = 66 * s;
      const doorX = screenX - doorW * 0.5;
      const doorY = groundY - doorH;

      const glow = ctx.createLinearGradient(doorX, doorY, doorX, groundY);
      glow.addColorStop(0, '#FFF3B0');
      glow.addColorStop(1, '#FF9F1C');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.roundRect(doorX, doorY, doorW, doorH, [8 * s, 8 * s, 0, 0]);
      ctx.fill();

      // Letrero neón llamativo «EL TACÓN»
      const signW = Math.min(viewportWidth * 0.7, 210 * s);
      const signH = 38 * s;
      const signY = topY + 20 * s;

      ctx.shadowColor = '#FF2A85';
      ctx.shadowBlur = 16 * s;
      ctx.fillStyle = '#140822';
      ctx.strokeStyle = '#00F5D4';
      ctx.lineWidth = Math.max(1.8, 2.5 * s);
      ctx.beginPath();
      ctx.roundRect(screenX - signW * 0.5, signY, signW, signH, 8 * s);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#FF4DA6';
      ctx.font = `900 ${Math.max(12, Math.round(16 * s))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('EL TACÓN', screenX, signY + signH * 0.52);

      ctx.restore();
    };

    const renderFrame = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;
      const currentPhase = phaseRef.current;
      const world = worldRef.current;
      const input = controlsRef?.current || { up: false, left: false, right: false };

      // 1. Actualizar lógica según fase
      if (currentPhase === 'ON_FOOT') {
        const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        const moveZ = input.up ? 1 : 0;
        const speedX = 165;
        const speedZ = 155;

        const maxLateral = WORLD_CONFIG.roadHalfWidth + WORLD_CONFIG.sidewalkWidth - 35;
        world.playerX = Math.max(
          -maxLateral,
          Math.min(maxLateral, world.playerX + moveX * speedX * dt)
        );
        world.playerZ = Math.max(
          45,
          Math.min(world.carZ - 35, world.playerZ + moveZ * speedZ * dt)
        );

        const movingNow = Math.abs(moveX) > 0 || moveZ > 0;
        world.isWalking = movingNow;
        if (movingNow) {
          world.walkCycle += dt * 11;
          soundEffects.playFootstep();
        }

        const dx = world.playerX - world.carX;
        const dz = world.carZ - world.playerZ;
        const distToCar = Math.hypot(dx, dz);
        const nearCar = distToCar < 125;

        if (nearCar !== canEnterRef.current) {
          canEnterRef.current = nearCar;
          onCanEnterCarChange?.(nearCar);
        }
      } else if (currentPhase === 'DRIVING') {
        if (canEnterRef.current) {
          canEnterRef.current = false;
          onCanEnterCarChange?.(false);
        }

        const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        const accel = input.up ? 1 : 0;

        const targetSpeed = accel ? 360 : 0;
        world.carSpeed += (targetSpeed - world.carSpeed) * Math.min(1, dt * 6);

        world.carX = Math.max(
          -WORLD_CONFIG.roadHalfWidth + 45,
          Math.min(WORLD_CONFIG.roadHalfWidth - 45, world.carX + steer * 195 * dt)
        );
        world.carZ += world.carSpeed * dt;
        world.playerX = world.carX;
        world.playerZ = world.carZ;

        if (world.carZ >= WORLD_CONFIG.taconDistance && !world.enteredFired) {
          world.enteredFired = true;
          world.carSpeed = 0;
          soundEffects.playMissionComplete();
          onReachTacon?.();
        }
      }

      // Actualizar NPCs sencillos en los andenes
      world.npcs.forEach((npc) => {
        npc.phase += dt * 4.5;
        if (npc.moving) {
          npc.x += npc.dir * 26 * dt;
          if (Math.abs(npc.x - npc.baseX) > 38) {
            npc.dir *= -1;
          }
        }
        if (currentPhase === 'ON_FOOT') {
          const distNpc = Math.hypot(world.playerX - npc.x, world.playerZ - npc.z);
          if (distNpc < 85) {
            soundEffects.playNpcReaction();
          }
        }
      });

      // Cámara detrás del jugador o detrás del carro
      const camAnchorX = currentPhase === 'DRIVING' ? world.carX : world.playerX;
      const camAnchorZ = currentPhase === 'DRIVING' ? world.carZ : world.playerZ;
      const horizonOffsetX = -camAnchorX * 0.28;
      const horizonY = getHorizonY(height);

      // 2. Cielo degradado vibrante estilo atardecer
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, '#1D2B64');
      skyGrad.addColorStop(0.55, '#F7797D');
      skyGrad.addColorStop(1, '#FBD786');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, horizonY + 4);

      // Sol suave en el horizonte
      ctx.save();
      ctx.fillStyle = 'rgba(255, 248, 214, 0.85)';
      ctx.beginPath();
      ctx.arc(width * 0.5 + horizonOffsetX * 0.6, horizonY - 22, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 3. Suelo y calle en perspectiva hacia el horizonte
      const groundGrad = ctx.createLinearGradient(0, horizonY, 0, height);
      groundGrad.addColorStop(0, '#334155');
      groundGrad.addColorStop(1, '#1E293B');
      ctx.fillStyle = groundGrad;
      ctx.fillRect(0, horizonY, width, height - horizonY);

      const farZ = 1400;
      const nearZ = 22;
      const farBounds = getRoadBoundsAtZ(farZ, width, height, horizonOffsetX);
      const nearBounds = getRoadBoundsAtZ(nearZ, width, height, horizonOffsetX);

      // Aceras laterales claras
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.moveTo(farBounds.sidewalkLeftX, farBounds.groundY);
      ctx.lineTo(farBounds.roadLeftX, farBounds.groundY);
      ctx.lineTo(nearBounds.roadLeftX, nearBounds.groundY);
      ctx.lineTo(nearBounds.sidewalkLeftX, nearBounds.groundY);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(farBounds.roadRightX, farBounds.groundY);
      ctx.lineTo(farBounds.sidewalkRightX, farBounds.groundY);
      ctx.lineTo(nearBounds.sidewalkRightX, nearBounds.groundY);
      ctx.lineTo(nearBounds.roadRightX, nearBounds.groundY);
      ctx.closePath();
      ctx.fill();

      // Asfalto gris oscuro
      ctx.fillStyle = '#272A34';
      ctx.beginPath();
      ctx.moveTo(farBounds.roadLeftX, farBounds.groundY);
      ctx.lineTo(farBounds.roadRightX, farBounds.groundY);
      ctx.lineTo(nearBounds.roadRightX, nearBounds.groundY);
      ctx.lineTo(nearBounds.roadLeftX, nearBounds.groundY);
      ctx.closePath();
      ctx.fill();

      // Bordes amarillos de calzada
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(farBounds.roadLeftX, farBounds.groundY);
      ctx.lineTo(nearBounds.roadLeftX, nearBounds.groundY);
      ctx.moveTo(farBounds.roadRightX, farBounds.groundY);
      ctx.lineTo(nearBounds.roadRightX, nearBounds.groundY);
      ctx.stroke();

      // Líneas divisorias centrales animadas al avanzar
      const scrollOffset = ((camAnchorZ % 120) + 120) % 120;
      for (let z = 1200 - scrollOffset; z > 45; z -= 120) {
        const b1 = getRoadBoundsAtZ(z, width, height, horizonOffsetX);
        const b2 = getRoadBoundsAtZ(Math.max(40, z - 55), width, height, horizonOffsetX);
        const mid1 = (b1.roadLeftX + b1.roadRightX) * 0.5;
        const mid2 = (b2.roadLeftX + b2.roadRightX) * 0.5;

        ctx.strokeStyle = 'rgba(248, 250, 252, 0.8)';
        ctx.lineWidth = Math.max(1.5, 4 * b2.scale);
        ctx.beginPath();
        ctx.moveTo(mid1, b1.groundY);
        ctx.lineTo(mid2, b2.groundY);
        ctx.stroke();
      }

      // 4. Edificios minimalistas a ambos lados (ordenados de lejos a cerca)
      const sortedBuildings = [...world.buildings].sort((a, b) => b.z - a.z);
      sortedBuildings.forEach((b) => {
        const relZ = b.z - camAnchorZ + 120;
        if (relZ <= 30 || relZ > 1500) return;

        const sideOffset =
          b.side === 'left'
            ? -(WORLD_CONFIG.roadHalfWidth + WORLD_CONFIG.sidewalkWidth + b.width * 0.55)
            : WORLD_CONFIG.roadHalfWidth + WORLD_CONFIG.sidewalkWidth + b.width * 0.55;

        const proj = projectToScreen({
          worldX: sideOffset - camAnchorX,
          worldY: 0,
          worldZ: relZ,
          viewportWidth: width,
          viewportHeight: height,
          horizonOffsetX,
        });
        if (!proj.visible) return;

        const w = b.width * proj.scale;
        const h = b.height * proj.scale;
        const leftX = proj.screenX - w * 0.5;
        const topY = proj.screenY - h;

        ctx.save();
        ctx.fillStyle = b.color;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = Math.max(1, 1.8 * proj.scale);
        ctx.beginPath();
        ctx.roundRect(leftX, topY, w, h, 4 * proj.scale);
        ctx.fill();
        ctx.stroke();

        // Ventanas minimalistas
        const cols = 3;
        const rows = 4;
        const padX = w * 0.16;
        const padY = h * 0.14;
        const cellW = (w - padX * 2) / cols;
        const cellH = (h - padY * 2) / rows;

        ctx.fillStyle = 'rgba(255, 251, 235, 0.85)';
        for (let r = 0; r < rows; r += 1) {
          for (let c = 0; c < cols; c += 1) {
            const winW = cellW * 0.52;
            const winH = cellH * 0.45;
            const winX = leftX + padX + c * cellW + (cellW - winW) * 0.5;
            const winY = topY + padY + r * cellH + (cellH - winH) * 0.5;
            ctx.fillRect(winX, winY, winW, winH);
          }
        }
        ctx.restore();
      });

      // 5. Destino al fondo: «El Tacón»
      const taconRelZ = WORLD_CONFIG.taconDistance - camAnchorZ + 90;
      if (taconRelZ > 35 && taconRelZ < 1700) {
        drawTaconDestination({
          taconZ: taconRelZ,
          viewportWidth: width,
          viewportHeight: height,
          horizonOffsetX,
        });
      }

      // 6. Entidades ordenadas por profundidad (NPCs, Lucía, Carro, Jason)
      const renderables = [];

      world.npcs.forEach((npc) => {
        const relZ = npc.z - camAnchorZ + 70;
        if (relZ > 30 && relZ < 1400) {
          renderables.push({
            z: relZ,
            draw: () => {
              const p = projectToScreen({
                worldX: npc.x - camAnchorX,
                worldY: 0,
                worldZ: relZ,
                viewportWidth: width,
                viewportHeight: height,
                horizonOffsetX,
              });
              drawStickCharacter({
                screenX: p.screenX,
                groundY: p.screenY,
                scale: p.scale,
                shirtColor: npc.shirtColor,
                hasHair: npc.hasHair,
                hairColor: npc.hairColor,
                walkPhase: npc.phase,
                isBackView: false,
              });
            },
          });
        }
      });

      // Lucía al lado del carro cuando aún no se han subido
      if (!world.luciaInCar) {
        const luciaRelZ = world.carZ - camAnchorZ + 70;
        if (luciaRelZ > 30 && luciaRelZ < 1400) {
          renderables.push({
            z: luciaRelZ,
            draw: () => {
              const p = projectToScreen({
                worldX: world.carX - 42 - camAnchorX,
                worldY: 0,
                worldZ: luciaRelZ,
                viewportWidth: width,
                viewportHeight: height,
                horizonOffsetX,
              });
              drawStickCharacter({
                screenX: p.screenX,
                groundY: p.screenY,
                scale: p.scale,
                shirtColor: '#EC4899',
                hasHair: true,
                hairColor: '#3B0764',
                walkPhase: Math.sin(now * 0.004) * 0.4,
                isBackView: true,
                label: 'Lucía',
              });
            },
          });
        }
      }

      // Carro
      const carRelZ = world.carZ - camAnchorZ + 70;
      if (carRelZ > 30 && carRelZ < 1400) {
        renderables.push({
          z: carRelZ,
          draw: () => {
            drawCar({
              worldX: world.carX - camAnchorX,
              worldZ: carRelZ,
              viewportWidth: width,
              viewportHeight: height,
              horizonOffsetX,
              hasLucia: world.luciaInCar,
              showMarker: currentPhase === 'ON_FOOT' && canEnterRef.current,
            });
          },
        });
      }

      // Jason (de espaldas cuando está a pie)
      if (currentPhase === 'ON_FOOT') {
        const playerRelZ = world.playerZ - camAnchorZ + 70;
        renderables.push({
          z: playerRelZ,
          draw: () => {
            const p = projectToScreen({
              worldX: world.playerX - camAnchorX,
              worldY: 0,
              worldZ: playerRelZ,
              viewportWidth: width,
              viewportHeight: height,
              horizonOffsetX,
            });
            drawStickCharacter({
              screenX: p.screenX,
              groundY: p.screenY,
              scale: p.scale,
              shirtColor: '#2563EB',
              hasHair: false,
              walkPhase: world.isWalking ? world.walkCycle : 0,
              isBackView: true,
              label: 'Jason',
            });
          },
        });
      }

      renderables.sort((a, b) => b.z - a.z);
      renderables.forEach((item) => item.draw());

      // HUD discreto de distancia a El Tacón
      const remainingMeters = Math.max(
        0,
        Math.round((WORLD_CONFIG.taconDistance - world.carZ) / 10)
      );
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.beginPath();
      ctx.roundRect(14, 14, 190, 34, 10);
      ctx.fill();

      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`El Tacón: ${remainingMeters} m`, 26, 31);
      ctx.restore();

      animationFrameId = window.requestAnimationFrame(renderFrame);
    };

    animationFrameId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [controlsRef, onCanEnterCarChange, onBoardCar, onReachTacon]);

  return <canvas ref={canvasRef} className="gta-game-canvas" />;
}