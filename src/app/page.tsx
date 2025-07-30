'use client';

import React, { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei';
import SmoothTransitionOrderbook from '@/components/3d/SmoothTransitionOrderbook';
import { useRealTimeOrderbook } from '@/services/realTimeDataManager';
import { ConnectionMonitor, DataQualityIndicator } from '@/components/ui/ConnectionMonitor';
import { NotificationSystem, ConnectionRecoveryPrompt, DataStalenessIndicator } from '@/components/ui/NotificationSystem';

export default function OrderbookVisualizerPage() {
  const [isStarted, setIsStarted] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [tryRealTime, setTryRealTime] = useState(true);
  const [showMonitor, setShowMonitor] = useState(false);
  const [showRecoveryPrompt, setShowRecoveryPrompt] = useState(false);
  
  const {
    data,
    connectionState,
    connectionStats,
    error,
    isRealTime,
    connectRealTime,
    connectDemo,
    disconnect,
    isConnected
  } = useRealTimeOrderbook(symbol);

  const handleGetStarted = async () => {
    setIsStarted(true);
    if (tryRealTime) {
      try {
        await connectRealTime();
      } catch (err) {
        console.log('Real-time connection failed, showing recovery prompt');
        setShowRecoveryPrompt(true);
      }
    } else {
      connectDemo();
    }
  };

  const handleToggleConnection = () => {
    if (isConnected) {
      disconnect();
      setIsStarted(false);
    } else {
      handleGetStarted();
    }
  };

  const handleRetryConnection = async () => {
    setShowRecoveryPrompt(false);
    try {
      await connectRealTime();
    } catch (err) {
      setShowRecoveryPrompt(true);
    }
  };

  const handleSwitchToDemo = () => {
    setShowRecoveryPrompt(false);
    connectDemo();
  };

  const getConnectionStatusText = () => {
    switch (connectionState) {
      case 'connected':
        return isRealTime ? 'Live Data (Real-time)' : 'Demo Mode (Simulated)';
      case 'connecting':
        return 'Connecting...';
      case 'disconnected':
        return 'Disconnected';
      case 'error':
        return 'Connection Error';
      default:
        return 'Unknown';
    }
  };

  const getConnectionStatusColor = () => {
    switch (connectionState) {
      case 'connected':
        return isRealTime ? 'text-green-400' : 'text-blue-400';
      case 'connecting':
        return 'text-yellow-400';
      case 'error':
        return 'text-red-400';
      default:
        return 'text-gray-400';
    }
  };

  return (
    <div className="w-screen h-screen relative overflow-hidden bg-gray-900">
      {/* Notification System */}
      <NotificationSystem
        connectionState={connectionState}
        isRealTime={isRealTime}
        error={error}
        dataGapDetected={false} // You can implement gap detection logic here
      />

      {/* Connection Recovery Prompt */}
      <ConnectionRecoveryPrompt
        show={showRecoveryPrompt}
        onRetry={handleRetryConnection}
        onSwitchToDemo={handleSwitchToDemo}
        attempts={connectionStats?.reconnections || 0}
      />

      {/* Data Staleness Indicator */}
      <DataStalenessIndicator
        lastUpdateTime={connectionStats?.lastUpdateTime || 0}
        isConnected={isConnected}
      />

      {/* Header */}
      <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-10">
        <h1 className="text-2xl font-bold text-white bg-gray-800 bg-opacity-90 px-6 py-3 rounded-lg shadow-lg">
          Real-Time 3D Orderbook Visualizer
        </h1>
      </div>

      {/* Status Panel */}
      {isStarted && (
        <div className="absolute top-4 left-4 z-10 bg-gray-800 bg-opacity-90 rounded-lg p-4 text-white shadow-lg">
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${
                  connectionState === 'connected' ? (isRealTime ? 'bg-green-500' : 'bg-blue-500') :
                  connectionState === 'connecting' ? 'bg-yellow-500 animate-pulse' :
                  connectionState === 'error' ? 'bg-red-500' : 'bg-gray-500'
                }`} />
                <span className={getConnectionStatusColor()}>
                  {getConnectionStatusText()}
                </span>
              </div>
              <button
                onClick={() => setShowMonitor(!showMonitor)}
                className="text-xs px-2 py-1 bg-gray-700 rounded hover:bg-gray-600 transition-colors"
              >
                {showMonitor ? 'Hide' : 'Monitor'}
              </button>
            </div>
            
            {connectionStats && (
              <>
                <div>Symbol: <span className="text-yellow-400">{symbol}</span></div>
                <div>Updates: <span className="text-green-400">{connectionStats.dataUpdates}</span></div>
                {isRealTime && (
                  <>
                    <div>Reconnections: <span className="text-orange-400">{connectionStats.reconnections}</span></div>
                    <div>Avg Latency: <span className="text-cyan-400">{connectionStats.averageLatency.toFixed(1)}ms</span></div>
                  </>
                )}
              </>
            )}
            
            {error && (
              <div className="text-red-400 text-xs mt-2 max-w-xs">
                {error}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Connection Monitor */}
      {showMonitor && isStarted && (
        <div className="absolute top-4 left-80 z-10">
          <ConnectionMonitor
            connectionState={connectionState}
            isRealTime={isRealTime}
            error={error}
            connectionStats={connectionStats}
          />
        </div>
      )}

      {/* Control Panel */}
      {isStarted && (
        <div className="absolute top-4 right-4 z-10 bg-gray-800 bg-opacity-90 rounded-lg p-4 text-white shadow-lg">
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <label className="text-sm">Auto Rotate:</label>
              <input
                type="checkbox"
                checked={autoRotate}
                onChange={(e) => setAutoRotate(e.target.checked)}
                className="rounded"
              />
            </div>
            
            <div className="flex items-center space-x-2">
              <label className="text-sm">Real-time:</label>
              <input
                type="checkbox"
                checked={tryRealTime}
                onChange={(e) => setTryRealTime(e.target.checked)}
                className="rounded"
              />
            </div>
            
            <div className="space-y-1">
              <label className="text-xs text-gray-300">Symbol:</label>
              <select
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                className="bg-gray-700 text-white text-sm rounded px-2 py-1 w-full"
                disabled={isConnected}
              >
                <option value="BTCUSDT">BTC/USDT</option>
                <option value="ETHUSDT">ETH/USDT</option>
                <option value="ADAUSDT">ADA/USDT</option>
              </select>
            </div>
            
            <button
              onClick={handleToggleConnection}
              className={`w-full px-3 py-2 rounded text-sm font-medium transition-colors ${
                isConnected 
                  ? 'bg-red-600 hover:bg-red-700 text-white' 
                  : 'bg-green-600 hover:bg-green-700 text-white'
              }`}
            >
              {isConnected ? 'Disconnect' : 'Reconnect'}
            </button>
          </div>
        </div>
      )}

      {/* Data Quality Indicator */}
      {isStarted && data && (
        <div className="absolute bottom-4 right-4 z-10">
          <DataQualityIndicator
            data={data}
            isConnected={isConnected}
            updateRate={connectionStats?.dataUpdates || 0}
          />
        </div>
      )}

      {/* Data Statistics */}
      {isStarted && data && (
        <div className="absolute bottom-4 left-4 z-10 bg-gray-800 bg-opacity-90 rounded-lg p-3 text-white shadow-lg">
          <div className="text-xs space-y-1">
            <div>Bid Levels: <span className="text-green-400">{data.bids.length}</span></div>
            <div>Ask Levels: <span className="text-red-400">{data.asks.length}</span></div>
            <div>Spread: <span className="text-yellow-400">
              {data.asks[0] && data.bids[0] 
                ? `$${(data.asks[0].price - data.bids[0].price).toFixed(2)}` 
                : 'N/A'}
            </span></div>
            <div>Max Quantity: <span className="text-blue-400">{data.maxQuantity.toFixed(4)}</span></div>
          </div>
        </div>
      )}

      {/* Main 3D Scene */}
      {isStarted && data ? (
        <Canvas className="w-full h-full">
          <PerspectiveCamera makeDefault position={[25, 20, 25]} fov={60} />
          <OrbitControls 
            enablePan={true} 
            enableZoom={true} 
            enableRotate={true}
            dampingFactor={0.05}
            enableDamping={true}
            minDistance={10}
            maxDistance={100}
            target={[0, 4, 0]}
          />
          
          {/* Enhanced Lighting Setup */}
          <ambientLight intensity={0.4} />
          <directionalLight position={[10, 10, 5]} intensity={1} castShadow />
          <directionalLight position={[-10, -10, -5]} intensity={0.5} />
          <pointLight position={[0, 20, 0]} intensity={0.8} color="#ffffff" />
          
          <Environment preset="night" />
          
          {/* Smooth Transition Orderbook Component */}
          <SmoothTransitionOrderbook
            data={data}
            autoRotate={autoRotate}
            timeDepth={12}
            transitionDuration={0.8}
            showDepthSurface={true}
            showCumulativeDepth={true}
          />
        </Canvas>
      ) : (
        /* Welcome Screen */
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900 z-30">
          <div className="bg-gray-800 text-white p-8 rounded-lg shadow-xl max-w-2xl text-center">
            <h2 className="text-3xl font-bold mb-6 text-green-400">Real-Time 3D Orderbook</h2>
            
            <div className="grid md:grid-cols-2 gap-6 mb-8">
              <div>
                <h3 className="text-lg font-semibold mb-3 text-blue-400">Visualization Features</h3>
                <ul className="text-left text-sm text-gray-300 space-y-2">
                  <li>• <strong>X-axis:</strong> Price levels</li>
                  <li>• <strong>Y-axis:</strong> Order quantities</li>
                  <li>• <strong>Z-axis:</strong> Market depth</li>
                  <li>• <strong>Green:</strong> Bid orders (buy)</li>
                  <li>• <strong>Red:</strong> Ask orders (sell)</li>
                  <li>• <strong>Smooth transitions:</strong> Real-time updates</li>
                </ul>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold mb-3 text-yellow-400">Real-Time Features</h3>
                <ul className="text-left text-sm text-gray-300 space-y-2">
                  <li>• <strong>Live data:</strong> Binance WebSocket</li>
                  <li>• <strong>Automatic fallback:</strong> Demo mode</li>
                  <li>• <strong>Connection recovery:</strong> Auto-reconnect</li>
                  <li>• <strong>Data gap detection:</strong> Quality monitoring</li>
                  <li>• <strong>Smooth updates:</strong> No animation disruption</li>
                  <li>• <strong>Performance stats:</strong> Latency tracking</li>
                </ul>
              </div>
            </div>
            
            <div className="mb-6">
              <label className="flex items-center justify-center space-x-2 text-sm">
                <input
                  type="checkbox"
                  checked={tryRealTime}
                  onChange={(e) => setTryRealTime(e.target.checked)}
                  className="rounded"
                />
                <span>Try real-time connection first (falls back to demo if failed)</span>
              </label>
            </div>
            
            <button
              onClick={handleGetStarted}
              disabled={connectionState === 'connecting'}
              className="bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 disabled:from-gray-600 disabled:to-gray-600 text-white px-8 py-3 rounded-lg text-lg font-semibold transition-all duration-300 shadow-lg"
            >
              {connectionState === 'connecting' ? 'Connecting...' : 'Launch 3D Visualizer'}
            </button>
            
            <p className="text-xs text-gray-400 mt-4">
              Use mouse to rotate, zoom, and explore the 3D orderbook in real-time
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
