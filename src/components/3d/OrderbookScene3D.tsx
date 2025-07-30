'use client';

import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei';
import SmoothTransitionOrderbook from './SmoothTransitionOrderbook';
import { ProcessedOrderbookData, PressureZone, CameraSettings } from '@/types/orderbook';

interface OrderbookScene3DProps {
  data: ProcessedOrderbookData | null;
  pressureZones: PressureZone[];
  showPressureZones: boolean;
  autoRotate: boolean;
  cameraSettings: CameraSettings;
  theme: 'dark' | 'light';
}

export const OrderbookScene3D: React.FC<OrderbookScene3DProps> = ({
  data,
  pressureZones,
  showPressureZones,
  autoRotate,
  cameraSettings,
  theme
}) => {
  const backgroundColor = theme === 'dark' ? '#0f0f23' : '#ffffff';
  const ambientLightIntensity = theme === 'dark' ? 0.4 : 0.8;
  const directionalLightIntensity = theme === 'dark' ? 0.8 : 1.0;

  return (
    <div className="w-full h-full bg-gray-900">
      <Canvas
        style={{ background: backgroundColor }}
        camera={{
          position: cameraSettings.position,
          fov: cameraSettings.fov,
          near: cameraSettings.near,
          far: cameraSettings.far
        }}
      >
        <Suspense fallback={null}>
          {/* Enhanced Lighting for 3D Orderbook */}
          <ambientLight intensity={ambientLightIntensity} />
          <directionalLight 
            position={[10, 10, 5]} 
            intensity={0.8}
            castShadow
          />
          <pointLight position={[-10, -10, -10]} intensity={0.3} />
          <pointLight position={[10, -10, 10]} intensity={0.2} color="#4ade80" />
          <pointLight position={[-10, 10, -10]} intensity={0.2} color="#ef4444" />

          {/* Environment */}
          <Environment preset={theme === 'dark' ? 'night' : 'dawn'} />

          {/* Enhanced 3D Orderbook Visualization with Pressure Zones */}
          {data && data.bids.length > 0 && data.asks.length > 0 && (
            <SmoothTransitionOrderbook 
              data={data}
              autoRotate={autoRotate}
              timeDepth={15}
              showPressureZones={showPressureZones}
              showHeatmap={showPressureZones}
              showAxisLabels={false}
              transitionDuration={0.3}
            />
          )}

          {/* Interactive Camera Controls */}
          <OrbitControls
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            autoRotate={false} // We handle rotation in Enhanced3DOrderbook
            maxDistance={50}
            minDistance={5}
            maxPolarAngle={Math.PI}
            minPolarAngle={0}
            target={cameraSettings.target}
            enableDamping={true}
            dampingFactor={0.05}
          />

          {/* Custom Camera */}
          <PerspectiveCamera
            makeDefault
            position={cameraSettings.position}
            fov={cameraSettings.fov}
            near={cameraSettings.near}
            far={cameraSettings.far}
          />
        </Suspense>
      </Canvas>

      {/* Loading Overlay */}
      {!data && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900 bg-opacity-80">
          <div className="text-white text-xl">Loading 3D Visualization...</div>
        </div>
      )}
    </div>
  );
};

// Performance monitoring component
export const PerformanceStats: React.FC = () => {
  const [fps, setFps] = React.useState(0);
  const frameCountRef = React.useRef(0);
  const lastTimeRef = React.useRef(Date.now());

  React.useEffect(() => {
    const updateFPS = () => {
      frameCountRef.current++;
      const now = Date.now();
      const delta = now - lastTimeRef.current;
      
      if (delta >= 1000) {
        setFps(Math.round((frameCountRef.current * 1000) / delta));
        frameCountRef.current = 0;
        lastTimeRef.current = now;
      }
      
      requestAnimationFrame(updateFPS);
    };
    
    updateFPS();
  }, []);

  return (
    <div className="absolute top-4 right-4 bg-black bg-opacity-50 text-white p-2 rounded">
      FPS: {fps}
    </div>
  );
};
