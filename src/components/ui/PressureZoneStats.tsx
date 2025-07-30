'use client';

import React from 'react';
import { PressureZoneAnalysis, PressureZoneAlert } from '@/services/pressureZoneAnalyzer';

interface PressureZoneStatsProps {
  analysis: PressureZoneAnalysis | null;
  className?: string;
}

const PressureZoneStats: React.FC<PressureZoneStatsProps> = ({ analysis, className = '' }) => {
  if (!analysis) {
    return (
      <div className={`bg-gray-800 p-4 rounded-lg ${className}`}>
        <h3 className="text-lg font-semibold text-white mb-2">Pressure Zone Analysis</h3>
        <p className="text-gray-400">No data available</p>
      </div>
    );
  }

  const { statistics, alerts } = analysis;

  const getSeverityColor = (severity: PressureZoneAlert['severity']) => {
    switch (severity) {
      case 'high': return 'text-red-400 bg-red-900/20';
      case 'medium': return 'text-yellow-400 bg-yellow-900/20';
      case 'low': return 'text-green-400 bg-green-900/20';
      default: return 'text-gray-400 bg-gray-900/20';
    }
  };

  const getAlertIcon = (type: PressureZoneAlert['type']) => {
    switch (type) {
      case 'formation': return '🆕';
      case 'breach': return '⚠️';
      case 'strengthening': return '📈';
      case 'weakening': return '📉';
      default: return '📊';
    }
  };

  return (
    <div className={`bg-gray-800 p-4 rounded-lg ${className}`}>
      <h3 className="text-lg font-semibold text-white mb-4">Pressure Zone Analysis</h3>
      
      {/* Statistics Overview */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-gray-700 p-3 rounded">
          <div className="text-sm text-gray-400">Total Zones</div>
          <div className="text-xl font-bold text-white">{statistics.totalZones}</div>
        </div>
        
        <div className="bg-gray-700 p-3 rounded">
          <div className="text-sm text-gray-400">Avg Intensity</div>
          <div className="text-xl font-bold text-white">{(statistics.averageIntensity * 100).toFixed(1)}%</div>
        </div>
        
        <div className="bg-green-900/20 p-3 rounded border border-green-700/30">
          <div className="text-sm text-green-400">Support Zones</div>
          <div className="text-xl font-bold text-green-300">{statistics.supportZones}</div>
        </div>
        
        <div className="bg-red-900/20 p-3 rounded border border-red-700/30">
          <div className="text-sm text-red-400">Resistance Zones</div>
          <div className="text-xl font-bold text-red-300">{statistics.resistanceZones}</div>
        </div>
      </div>

      {/* Strongest Zone */}
      {statistics.strongestZone && (
        <div className="mb-6">
          <h4 className="text-md font-semibold text-white mb-2">Strongest Zone</h4>
          <div className="bg-blue-900/20 p-3 rounded border border-blue-700/30">
            <div className="flex justify-between items-center">
              <div>
                <div className="text-blue-300 font-semibold">
                  {statistics.strongestZone.type.toUpperCase()} - ${statistics.strongestZone.centerPrice.toFixed(2)}
                </div>
                <div className="text-sm text-gray-400">
                  {statistics.strongestZone.pressureType} • {statistics.strongestZone.orderCount} orders
                </div>
              </div>
              <div className="text-right">
                <div className="text-blue-300 font-bold">
                  {(statistics.strongestZone.intensity * 100).toFixed(1)}%
                </div>
                <div className="text-sm text-gray-400">
                  Vol: {statistics.strongestZone.totalVolume.toFixed(1)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Critical Levels */}
      {statistics.criticalLevels.length > 0 && (
        <div className="mb-6">
          <h4 className="text-md font-semibold text-white mb-2">Critical Levels</h4>
          <div className="grid grid-cols-2 gap-2">
            {statistics.criticalLevels.slice(0, 6).map((level, index) => (
              <div key={index} className="bg-purple-900/20 px-3 py-2 rounded border border-purple-700/30">
                <div className="text-purple-300 font-mono">${level.toFixed(2)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Alerts */}
      {alerts.length > 0 && (
        <div>
          <h4 className="text-md font-semibold text-white mb-2">Recent Alerts</h4>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {alerts.slice(0, 5).map((alert) => (
              <div
                key={alert.id}
                className={`p-3 rounded border ${getSeverityColor(alert.severity)}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{getAlertIcon(alert.type)}</span>
                    <div className="flex-1">
                      <div className="text-sm font-medium">{alert.message}</div>
                      <div className="text-xs opacity-75 mt-1">
                        {new Date(alert.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getSeverityColor(alert.severity)}`}>
                    {alert.severity}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Zone Type Legend */}
      <div className="mt-6 pt-4 border-t border-gray-700">
        <h4 className="text-sm font-semibold text-gray-400 mb-2">Zone Types</h4>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-500 rounded"></div>
            <span className="text-gray-300">Support</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-500 rounded"></div>
            <span className="text-gray-300">Resistance</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-blue-500 rounded"></div>
            <span className="text-gray-300">Accumulation</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-purple-500 rounded"></div>
            <span className="text-gray-300">Distribution</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PressureZoneStats;
