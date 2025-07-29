'use client';

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Mesh, BufferGeometry, BufferAttribute, Group } from 'three';
import { ChartPoint, MeshData } from '@/types/orderbook';

interface OrderbookMeshProps {
  meshData: MeshData;
  opacity?: number;
}

export const OrderbookMesh: React.FC<OrderbookMeshProps> = ({ 
  meshData, 
  opacity = 0.8 
}) => {
  const meshRef = useRef<Mesh>(null);

  const geometry = useMemo(() => {
    const geom = new BufferGeometry();
    geom.setAttribute('position', new BufferAttribute(meshData.positions, 3));
    geom.setAttribute('color', new BufferAttribute(meshData.colors, 3));
    geom.setIndex(Array.from(meshData.indices));
    geom.computeVertexNormals();
    return geom;
  }, [meshData]);

  useFrame((state) => {
    if (meshRef.current) {
      // Add subtle animation to make the visualization more dynamic
      meshRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.1) * 0.05;
    }
  });

  return (
    <mesh ref={meshRef} geometry={geometry}>
      <meshPhongMaterial
        vertexColors
        transparent
        opacity={opacity}
        shininess={100}
      />
    </mesh>
  );
};

interface PressureZoneVisualizerProps {
  zones: Array<{
    type: 'support' | 'resistance';
    price: number;
    strength: number;
    volume: number;
  }>;
  priceRange: { min: number; max: number };
}

export const PressureZoneVisualizer: React.FC<PressureZoneVisualizerProps> = ({ 
  zones, 
  priceRange 
}) => {
  return (
    <group>
      {zones.map((zone, index) => {
        const normalizedPrice = ((zone.price - priceRange.min) / (priceRange.max - priceRange.min)) * 20 - 10;
        const radius = zone.strength * 2;
        const color = zone.type === 'support' ? '#4ade80' : '#f87171';
        
        return (
          <mesh key={index} position={[normalizedPrice, 0, 0]}>
            <cylinderGeometry args={[radius, radius, 0.1, 8]} />
            <meshBasicMaterial color={color} transparent opacity={0.3} />
          </mesh>
        );
      })}
    </group>
  );
};

interface GridHelperComponentProps {
  size?: number;
  divisions?: number;
}

export const GridHelper: React.FC<GridHelperComponentProps> = ({ 
  size = 20, 
  divisions = 20 
}) => {
  return (
    <gridHelper args={[size, divisions]} />
  );
};

interface AxesHelperComponentProps {
  size?: number;
}

export const AxesHelper: React.FC<AxesHelperComponentProps> = ({ size = 5 }) => {
  return <axesHelper args={[size]} />;
};

interface DataPointsProps {
  points: ChartPoint[];
  animate?: boolean;
}

export const DataPoints: React.FC<DataPointsProps> = ({ points, animate = true }) => {
  const groupRef = useRef<Group>(null);

  useFrame(() => {
    if (animate && groupRef.current) {
      groupRef.current.rotation.y += 0.001;
    }
  });

  return (
    <group ref={groupRef}>
      {points.map((point, index) => {
        const color = point.type === 'bid' ? '#22c55e' : '#ef4444';
        const height = point.y * 0.05; // Scale for visual appeal
        
        return (
          <mesh key={index} position={[point.x * 0.001, height / 2, point.z * 0.0001]}>
            <boxGeometry args={[0.1, height, 0.1]} />
            <meshPhongMaterial 
              color={color} 
              transparent 
              opacity={point.intensity * 0.8 + 0.2} 
            />
          </mesh>
        );
      })}
    </group>
  );
};

interface PriceLabelsProps {
  priceRange: { min: number; max: number };
  steps?: number;
}

export const PriceLabels: React.FC<PriceLabelsProps> = ({ 
  priceRange, 
  steps = 5 
}) => {
  const labels = useMemo(() => {
    const step = (priceRange.max - priceRange.min) / steps;
    return Array.from({ length: steps + 1 }, (_, i) => ({
      price: priceRange.min + i * step,
      position: (i / steps) * 20 - 10
    }));
  }, [priceRange, steps]);

  return (
    <group>
      {labels.map((label, index) => (
        <mesh key={index} position={[label.position, -1, 0]}>
          <planeGeometry args={[2, 0.5]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
        </mesh>
      ))}
    </group>
  );
};
