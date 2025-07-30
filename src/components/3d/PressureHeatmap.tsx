'use client';

import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Mesh, PlaneGeometry, ShaderMaterial, Color, Vector2 } from 'three';
import { PressureZone } from '@/types/orderbook';

interface PressureHeatmapProps {
  pressureZones: PressureZone[];
  maxPrice: number;
  minPrice: number;
  width?: number;
  height?: number;
  opacity?: number;
  animate?: boolean;
}

const PressureHeatmap: React.FC<PressureHeatmapProps> = ({
  pressureZones,
  maxPrice,
  minPrice,
  width = 20,
  height = 20,
  opacity = 0.6,
  animate = true
}) => {
  const meshRef = useRef<Mesh>(null);
  const materialRef = useRef<ShaderMaterial>(null);

  // Create heatmap data texture
  const heatmapData = useMemo(() => {
    const resolution = 128;
    const data = new Float32Array(resolution * resolution * 4);
    
    // Generate heatmap based on pressure zones
    for (let y = 0; y < resolution; y++) {
      for (let x = 0; x < resolution; x++) {
        const price = minPrice + ((maxPrice - minPrice) * x / resolution);
        const depth = y / resolution; // Normalized depth
        
        let intensity = 0;
        let colorR = 0, colorG = 0, colorB = 0;
        
        // Calculate intensity from nearby pressure zones
        for (const zone of pressureZones) {
          if (price >= zone.minPrice && price <= zone.maxPrice) {
            const distanceFromCenter = Math.abs(price - zone.centerPrice);
            const maxDistance = (zone.maxPrice - zone.minPrice) / 2;
            const distanceFactor = Math.max(0, 1 - (distanceFromCenter / maxDistance));
            const zoneIntensity = zone.intensity * distanceFactor;
            
            intensity = Math.max(intensity, zoneIntensity);
            
            // Color mixing based on zone type
            switch (zone.pressureType) {
              case 'support':
                colorG += zoneIntensity * 0.8; // Green
                break;
              case 'resistance':
                colorR += zoneIntensity * 0.8; // Red
                break;
              case 'accumulation':
                colorB += zoneIntensity * 0.8; // Blue
                break;
              case 'distribution':
                colorR += zoneIntensity * 0.5; // Purple
                colorB += zoneIntensity * 0.5;
                break;
            }
          }
        }
        
        // Add gradient effect based on depth
        const depthFactor = Math.sin(depth * Math.PI) * 0.3;
        intensity += depthFactor;
        
        const index = (y * resolution + x) * 4;
        data[index] = Math.min(colorR, 1);     // R
        data[index + 1] = Math.min(colorG, 1); // G
        data[index + 2] = Math.min(colorB, 1); // B
        data[index + 3] = Math.min(intensity, 1); // A
      }
    }
    
    return { data, resolution };
  }, [pressureZones, maxPrice, minPrice]);

  // Custom shader for advanced heatmap rendering
  const shaderMaterial = useMemo(() => {
    return new ShaderMaterial({
      transparent: true,
      uniforms: {
        time: { value: 0 },
        opacity: { value: opacity },
        heatmapTexture: { value: null },
        resolution: { value: new Vector2(heatmapData.resolution, heatmapData.resolution) }
      },
      vertexShader: `
        varying vec2 vUv;
        
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform float opacity;
        uniform sampler2D heatmapTexture;
        uniform vec2 resolution;
        
        varying vec2 vUv;
        
        // Smooth interpolation function
        float smoothstep3(float edge0, float edge1, float x) {
          float t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
          return t * t * (3.0 - 2.0 * t);
        }
        
        // Generate procedural heatmap
        vec4 generateHeatmap(vec2 uv) {
          vec4 color = vec4(0.0);
          
          // Sample multiple points for smooth gradient
          for (float x = -1.0; x <= 1.0; x += 0.5) {
            for (float y = -1.0; y <= 1.0; y += 0.5) {
              vec2 offset = vec2(x, y) / resolution;
              vec2 sampleUv = uv + offset;
              
              if (sampleUv.x >= 0.0 && sampleUv.x <= 1.0 && sampleUv.y >= 0.0 && sampleUv.y <= 1.0) {
                // Create pressure zones procedurally
                float dist = length(sampleUv - vec2(0.3, 0.7)) * 3.0;
                float intensity1 = 1.0 - smoothstep3(0.0, 1.0, dist);
                
                dist = length(sampleUv - vec2(0.7, 0.3)) * 2.5;
                float intensity2 = 1.0 - smoothstep3(0.0, 1.0, dist);
                
                dist = length(sampleUv - vec2(0.5, 0.5)) * 4.0;
                float intensity3 = 1.0 - smoothstep3(0.0, 1.0, dist);
                
                // Animated waves
                float wave = sin(time * 2.0 + sampleUv.x * 10.0) * 0.1;
                
                // Color zones differently
                color.r += intensity1 * (0.8 + wave); // Support zone (red)
                color.g += intensity2 * (0.6 + wave); // Resistance zone (green)
                color.b += intensity3 * (0.9 + wave); // Accumulation zone (blue)
                color.a += (intensity1 + intensity2 + intensity3) * 0.3;
              }
            }
          }
          
          // Normalize and apply effects
          color.rgb = min(color.rgb, vec3(1.0));
          color.a = min(color.a, 1.0);
          
          // Add pulse effect
          float pulse = 1.0 + sin(time * 3.0) * 0.1;
          color.a *= pulse;
          
          return color;
        }
        
        void main() {
          vec4 heatmapColor = generateHeatmap(vUv);
          
          // Apply intensity-based alpha
          heatmapColor.a *= opacity;
          
          // Add gradient effect from center
          float centerDist = length(vUv - vec2(0.5));
          heatmapColor.a *= (1.0 - centerDist * 0.5);
          
          gl_FragColor = heatmapColor;
        }
      `
    });
  }, [opacity, heatmapData.resolution]);

  // Animation loop
  useFrame((state) => {
    if (animate && materialRef.current) {
      materialRef.current.uniforms.time.value = state.clock.getElapsedTime();
    }
  });

  return (
    <group>
      {/* Main heatmap overlay */}
      <mesh
        ref={meshRef}
        position={[0, 0.01, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[width, height]} />
        <shaderMaterial
          ref={materialRef}
          attach="material"
          {...shaderMaterial}
        />
      </mesh>

      {/* Grid lines for reference */}
      <group position={[0, 0.02, 0]}>
        {/* Vertical grid lines */}
        {Array.from({ length: 11 }, (_, i) => (
          <mesh key={`v-${i}`} position={[width * (i / 10 - 0.5), 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.05, height]} />
            <meshBasicMaterial color="#333333" transparent opacity={0.3} />
          </mesh>
        ))}
        
        {/* Horizontal grid lines */}
        {Array.from({ length: 11 }, (_, i) => (
          <mesh key={`h-${i}`} position={[0, 0, height * (i / 10 - 0.5)]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[width, 0.05]} />
            <meshBasicMaterial color="#333333" transparent opacity={0.3} />
          </mesh>
        ))}
      </group>

      {/* Pressure zone indicators */}
      {pressureZones.map((zone) => {
        const normalizedX = ((zone.centerPrice - minPrice) / (maxPrice - minPrice)) * width - width / 2;
        const side = zone.side === 'bid' ? -height / 4 : height / 4;
        
        return (
          <group key={zone.id} position={[normalizedX, 0.03, side]}>
            {/* Zone marker */}
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[zone.intensity * 2, 16]} />
              <meshBasicMaterial
                color={
                  zone.pressureType === 'support' ? '#22c55e' :
                  zone.pressureType === 'resistance' ? '#ef4444' :
                  zone.pressureType === 'accumulation' ? '#3b82f6' : '#a855f7'
                }
                transparent
                opacity={0.6}
              />
            </mesh>
            
            {/* Intensity pulse */}
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[zone.intensity * 1.5, zone.intensity * 2.5, 16]} />
              <meshBasicMaterial
                color={
                  zone.pressureType === 'support' ? '#22c55e' :
                  zone.pressureType === 'resistance' ? '#ef4444' :
                  zone.pressureType === 'accumulation' ? '#3b82f6' : '#a855f7'
                }
                transparent
                opacity={0.4}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

export default PressureHeatmap;
