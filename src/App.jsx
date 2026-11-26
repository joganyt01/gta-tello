import { useCallback, useEffect, useRef, useState } from 'react';
import GameCanvas from './components/GameCanvas';
import LoadingTipScreen from './components/LoadingTipScreen';
import MissionPassed from './components/MissionPassed';
import MobileControls from './components/MobileControls';
import { soundEffects } from './utils/soundEffects';

export default function App() {
  // Estados: LOADING -> ON_FOOT -> DRIVING -> ENTERED_TACON
  const [phase, setPhase] = useState('LOADING');
  const [canEnterCar, setCanEnterCar] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  const controlsRef = useRef({
    up: false,
    left: false,
    right: false,
  });

  const handleStartGame = useCallback(() => {
    setCanEnterCar(false);
    setPhase('ON_FOOT');
  }, []);

  const handleBoardCar = useCallback(() => {
    if (phase !== 'ON_FOOT' || !canEnterCar) return;
    setCanEnterCar(false);
    setPhase('DRIVING');
    soundEffects.playCarStart();
  }, [phase, canEnterCar]);

  const handleReachTacon = useCallback(() => {
    setPhase('ENTERED_TACON');
  }, []);

  const handleRestart = useCallback(() => {
    controlsRef.current = { up: false, left: false, right: false };
    setCanEnterCar(false);
    setResetSignal((prev) => prev + 1);
    setPhase('ON_FOOT');
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();

      if (key === 'w' || key === 'arrowup') {
        controlsRef.current.up = true;
      } else if (key === 'a' || key === 'arrowleft') {
        controlsRef.current.left = true;
      } else if (key === 'd' || key === 'arrowright') {
        controlsRef.current.right = true;
      } else if (key === 'e' || key === 'f') {
        if (phase === 'ON_FOOT' && canEnterCar) {
          e.preventDefault();
          handleBoardCar();
        }
      }
    };

    const handleKeyUp = (e) => {
      const key = e.key.toLowerCase();

      if (key === 'w' || key === 'arrowup') {
        controlsRef.current.up = false;
      } else if (key === 'a' || key === 'arrowleft') {
        controlsRef.current.left = false;
      } else if (key === 'd' || key === 'arrowright') {
        controlsRef.current.right = false;
      }
    };

    const handleBlur = () => {
      controlsRef.current = { up: false, left: false, right: false };
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [phase, canEnterCar, handleBoardCar]);

  return (
    <main className="gta-app-shell">
      {phase === 'LOADING' && (
        <LoadingTipScreen onStartGame={handleStartGame} />
      )}

      {phase !== 'LOADING' && (
        <GameCanvas
          phase={phase}
          resetSignal={resetSignal}
          controlsRef={controlsRef}
          onCanEnterCarChange={setCanEnterCar}
          onBoardCar={handleBoardCar}
          onReachTacon={handleReachTacon}
        />
      )}

      {(phase === 'ON_FOOT' || phase === 'DRIVING') && (
        <MobileControls
          phase={phase}
          canEnterCar={canEnterCar}
          onEnterCar={handleBoardCar}
          controlsRef={controlsRef}
        />
      )}

      {phase === 'ENTERED_TACON' && (
        <MissionPassed onRestart={handleRestart} />
      )}
    </main>
  );
}