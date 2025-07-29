'use client';

import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei';
import { 
  OrderbookMesh, 
  PressureZoneVisualizer, 
  GridHelper, 
  AxesHelper,
  DataPoints,
  PriceLabels 
} from './OrderbookMesh';
import { ProcessedOrderbookData, PressureZone, CameraSettings } from '@/types/orderbook';
import { OrderbookDataProcessor } from '@/utils/orderbookProcessor';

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
  const { meshData, chartPoints } = React.useMemo(() => {
    if (!data) {
      return { meshData: null, chartPoints: [] };
    }

    const processor = new OrderbookDataProcessor();
    const points = processor.generateChartPoints(data);
    const mesh = processor.generateMeshData(points);
    
    return {
      meshData: mesh,
      chartPoints: points
    };
  }, [data]);

  const backgroundColor = theme === 'dark' ? '#0f0f23' : '#ffffff';
  const ambientLightIntensity = theme === 'dark' ? 0.3 : 0.6;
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
          {/* Lighting */}
          <ambientLight intensity={ambientLightIntensity} />
          <directionalLight 
            position={[10, 10, 5]} 
            intensity={directionalLightIntensity}
            castShadow
          />
          <pointLight position={[-10, -10, -10]} intensity={0.3} />

          {/* Environment */}
          <Environment preset={theme === 'dark' ? 'night' : 'dawn'} />

          {/* Grid and Axes */}
          <GridHelper size={20} divisions={20} />
          <AxesHelper size={8} />

          {/* Orderbook Data Visualization */}
          {meshData && (
            <>
              <OrderbookMesh 
                meshData={meshData.bids} 
                opacity={0.7}
              />
              <OrderbookMesh 
                meshData={meshData.asks} 
                opacity={0.7}
              />
            </>
          )}

          {/* Data Points */}
          {chartPoints.length > 0 && (
            <DataPoints points={chartPoints} animate={autoRotate} />
          )}

          {/* Pressure Zones */}
          {showPressureZones && data && (
            <PressureZoneVisualizer 
              zones={pressureZones} 
              priceRange={data.priceRange} 
            />
          )}

          {/* Price Labels */}
          {data && (
            <PriceLabels priceRange={data.priceRange} steps={5} />
          )}

          {/* Camera Controls */}
          <OrbitControls
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            autoRotate={autoRotate}
            autoRotateSpeed={1.5}
            maxPolarAngle={Math.PI}
            minPolarAngle={0}
            target={cameraSettings.target}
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
      <Suspense fallback={
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900 bg-opacity-80">
          <div className="text-white text-xl">Loading 3D Visualization...</div>
        </div>
      }>
        {/* This ensures the fallback is shown while Three.js loads */}
      </Suspense>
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
