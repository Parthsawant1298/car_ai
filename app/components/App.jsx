'use client'
import AlertPanel from '@/app/components/AlertPanel'
import FaceDetection from '@/app/components/FaceDetection'
import GameCanvas from '@/app/components/GameCanvas'
import GameStats from '@/app/components/GameStats'
import { useCallback, useEffect, useState } from 'react'

const SmartDriveSimulator = () => {
  const [isDrowsy, setIsDrowsy] = useState(false)
  const [isGameActive, setIsGameActive] = useState(true) // Auto-start enabled
  const [score, setScore] = useState(0)
  const [sessionTime, setSessionTime] = useState(0)
  const [alertCount, setAlertCount] = useState(0)
  const [alertActive, setAlertActive] = useState(false)

  useEffect(() => {
    let interval
    if (isGameActive) {
      interval = setInterval(() => {
        setSessionTime(prev => prev + 1)
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [isGameActive])

  const handleDrowsinessDetected = useCallback((drowsy) => {
    setIsDrowsy(drowsy)
    if (drowsy) {
      setAlertCount(prev => prev + 1)
    }
  }, [])

  const handleAlertStatusChange = useCallback((active) => {
    setAlertActive(active)
  }, [])

  const handleGameStateChange = useCallback((active) => {
    setIsGameActive(active)
  }, [])

  const handleScoreUpdate = useCallback((newScore) => {
    setScore(newScore)
  }, [])

  const handleAlertDismiss = useCallback(() => {
    setAlertActive(false)
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      {/* Professional Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white text-xl font-bold">AI</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Smart Drive AI Co-Pilot</h1>
                <p className="text-sm text-gray-600">Advanced Driver Assistance System</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="text-sm font-medium text-gray-900">Real-Time Detection</div>
                <div className="text-xs text-gray-500">Powered by Computer Vision</div>
              </div>
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Driver Monitoring Panel */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
                <h2 className="text-xl font-semibold text-white flex items-center">
                  <div className="w-6 h-6 bg-white bg-opacity-20 rounded-full flex items-center justify-center mr-3">
                    <span className="text-sm">👁️</span>
                  </div>
                  Driver Monitoring
                </h2>
                <p className="text-blue-100 text-sm mt-1">Real-time facial analysis</p>
              </div>
              <div className="p-6">
                <FaceDetection 
                  onDrowsinessDetected={handleDrowsinessDetected}
                  onAlertStatusChange={handleAlertStatusChange}
                  isGameActive={isGameActive}
                />
                
                {/* Enhanced Status Display */}
                <div className="mt-6 space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50 border border-gray-200">
                    <span className="text-gray-700 font-medium">Driver Status</span>
                    <div className={`flex items-center space-x-2 px-3 py-1 rounded-full ${
                      isDrowsy 
                        ? 'bg-red-100 text-red-800' 
                        : 'bg-green-100 text-green-800'
                    }`}>
                      <div className={`w-2 h-2 rounded-full ${
                        isDrowsy ? 'bg-red-500 animate-pulse' : 'bg-green-500'
                      }`}></div>
                      <span className="text-sm font-semibold">
                        {isDrowsy ? 'AUTOPILOT ACTIVE' : 'ALERT & DRIVING'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Game Statistics */}
            <GameStats 
              score={score}
              isAutopilot={isDrowsy}
              sessionTime={sessionTime}
              alertCount={alertCount}
            />
          </div>

          {/* Driving Simulator Panel */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-green-600 to-emerald-700 px-6 py-4">
                <h2 className="text-xl font-semibold text-white flex items-center">
                  <div className="w-6 h-6 bg-white bg-opacity-20 rounded-full flex items-center justify-center mr-3">
                    <span className="text-sm">🚗</span>
                  </div>
                  AI Driving Simulator
                </h2>
                <p className="text-green-100 text-sm mt-1">Intelligent autopilot demonstration</p>
              </div>
              <div className="p-6">
                <GameCanvas 
                  isDrowsy={isDrowsy}
                  onGameStateChange={handleGameStateChange}
                  onScoreUpdate={handleScoreUpdate}
                />
              </div>
            </div>

            {/* Instructions Panel */}
            <div className="mt-6 bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-purple-600 to-purple-700 px-6 py-4">
                <h3 className="text-lg font-semibold text-white flex items-center">
                  <div className="w-6 h-6 bg-white bg-opacity-20 rounded-full flex items-center justify-center mr-3">
                    <span className="text-sm">📋</span>
                  </div>
                  System Features
                </h3>
                <p className="text-purple-100 text-sm mt-1">Advanced driver assistance capabilities</p>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <h4 className="font-semibold text-gray-900 text-sm uppercase tracking-wide">Manual Driving</h4>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-gray-700 text-sm">WASD key controls</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-gray-700 text-sm">Real-time face tracking</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-gray-700 text-sm">Lane-specific obstacle warnings</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-gray-700 text-sm">Voice guidance system</span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <h4 className="font-semibold text-gray-900 text-sm uppercase tracking-wide">AI Autopilot</h4>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span className="text-gray-700 text-sm">2-second eye closure trigger</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span className="text-gray-700 text-sm">Complete control override</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span className="text-gray-700 text-sm">Intelligent obstacle avoidance</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span className="text-gray-700 text-sm">Instant manual restoration</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Quick Start Guide */}
                <div className="mt-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <h4 className="text-gray-900 font-semibold mb-3 flex items-center">
                    <span className="w-5 h-5 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mr-2 text-xs font-bold">i</span>
                    Quick Start Guide
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-gray-600">
                    <div className="flex items-center space-x-2">
                      <span className="w-5 h-5 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-xs font-bold">1</span>
                      <span>Allow camera permissions</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="w-5 h-5 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-xs font-bold">2</span>
                      <span>Position face in camera view</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="w-5 h-5 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-xs font-bold">3</span>
                      <span>Press WASD to start driving</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="w-5 h-5 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-xs font-bold">4</span>
                      <span>Close eyes to test autopilot</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-12 text-center py-8 border-t border-gray-200">
          <div className="flex items-center justify-center space-x-2 text-gray-600">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white text-sm font-bold">AI</span>
            </div>
            <span className="text-lg font-semibold">Smart Drive AI Co-Pilot</span>
          </div>
          <p className="text-gray-500 text-sm mt-2">Advanced Driver Assistance System • Real-time Computer Vision Technology</p>
        </footer>
      </div>

      {/* Emergency Alert Overlay */}
      <AlertPanel 
        isAlert={alertActive}
        alertType="drowsiness"
        onDismiss={handleAlertDismiss}
      />
    </div>
  )
}

export default SmartDriveSimulator