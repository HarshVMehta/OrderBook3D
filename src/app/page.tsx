'use client';

import React, { useState } from 'react';
import { OrderbookScene3D, PerformanceStats } from '@/components/3d/OrderbookScene3D';
import { ControlPanel, DataStats } from '@/components/ui/ControlPanel';
import useOrderbook from '@/hooks/useOrderbook_simple';
import { VisualizationSettings, CameraSettings } from '@/types/orderbook';

const defaultSettings: VisualizationSettings = {
  symbol: 'BTCUSDT',
  depth: 50,
  updateInterval: 200,
  showPressureZones: true,
  autoRotate: false,
  theme: 'dark',
  venues: [
    {
      id: 'binance',
      name: 'Binance',
      baseUrl: 'https://api.binance.com',
      wsUrl: 'wss://stream.binance.com:9443',
      enabled: true,
      color: '#f0b90b'
    }
  ]
};

const defaultCameraSettings: CameraSettings = {
  position: [20, 15, 20], // Better position for 3D orderbook viewing
  target: [0, 3, 0], // Look slightly up to see the bars better
  fov: 60, // Wider field of view
  near: 0.1,
  far: 1000
};

export default function OrderbookVisualizerPage() {
  const [settings, setSettings] = useState<VisualizationSettings>(defaultSettings);
  const [cameraSettings] = useState<CameraSettings>(defaultCameraSettings);

  const {
    data,
    pressureZones,
    connectionStatus,
    isConnected,
    error,
    connect,
    disconnect,
    stats
  } = useOrderbook(settings);

  const handleSettingsChange = (newSettings: Partial<VisualizationSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  return (
    <div className="w-screen h-screen relative overflow-hidden">
      {/* Page Title */}
      <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-10">
        <h1 className="text-2xl font-bold text-white bg-gray-800 bg-opacity-80 px-4 py-2 rounded-lg shadow-lg">
          Orderbook Depth 3D Visualizer
        </h1>
      </div>

      {/* Error Display */}
      {error && connectionStatus !== 'demo' && (
        <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-20 bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg">
          Error: {error}
        </div>
      )}

      {/* Demo Mode Indicator */}
      {connectionStatus === 'demo' && (
        <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-20 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg">
          Demo Mode: Using simulated data for visualization
        </div>
      )}

      {/* Control Panel */}
      <ControlPanel
        settings={settings}
        onSettingsChange={handleSettingsChange}
        isConnected={isConnected}
        onConnect={connect}
        onDisconnect={disconnect}
        connectionStatus={connectionStatus}
      />

      {/* Data Statistics */}
      <DataStats data={stats} />

      {/* Performance Monitor */}
      <PerformanceStats />

      {/* Main 3D Scene */}
      <OrderbookScene3D
        data={data}
        pressureZones={pressureZones}
        showPressureZones={settings.showPressureZones}
        autoRotate={settings.autoRotate}
        cameraSettings={cameraSettings}
        theme={settings.theme}
      />

      {/* Instructions Overlay */}
      {!isConnected && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900 bg-opacity-80 z-30">
          <div className="bg-gray-800 text-white p-8 rounded-lg shadow-xl max-w-md text-center">
            <h2 className="text-xl font-bold mb-4">3D Orderbook Visualizer</h2>
            <p className="mb-4 text-gray-300">
              Experience cryptocurrency orderbook data in an interactive 3D environment.
            </p>
            <ul className="text-left text-sm text-gray-400 mb-6 space-y-2">
              <li>• <strong>X-axis:</strong> Price levels (left-right)</li>
              <li>• <strong>Y-axis:</strong> Order quantities (height)</li>
              <li>• <strong>Z-axis:</strong> Time depth (front-back)</li>
              <li>• <strong>Green bars:</strong> Bid orders (buy side)</li>
              <li>• <strong>Red bars:</strong> Ask orders (sell side)</li>
              <li>• <strong>Controls:</strong> Click + drag to rotate, scroll to zoom</li>
            </ul>
            <p className="text-sm text-gray-300 mb-4">
              The visualization auto-rotates around the time axis to showcase the temporal dimension. Use mouse controls for detailed exploration.
            </p>
            <button
              onClick={connect}
              disabled={connectionStatus === 'connecting'}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white px-6 py-2 rounded-lg transition-colors"
            >
              {connectionStatus === 'connecting' ? 'Connecting...' : 'Get Started'}
            </button>
          </div>
        </div>
      )}

      {/* Connection Status Indicator */}
      <div className={`absolute top-4 right-4 w-3 h-3 rounded-full ${
        connectionStatus === 'connected' ? 'bg-green-500' :
        connectionStatus === 'demo' ? 'bg-blue-500' :
        connectionStatus === 'connecting' ? 'bg-yellow-500 animate-pulse' :
        connectionStatus === 'error' ? 'bg-red-500' : 'bg-gray-500'
      }`} />
    </div>
  );
}
