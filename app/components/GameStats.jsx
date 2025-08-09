'use client'
import { useEffect, useState } from 'react'

const GameStats = ({ score, isAutopilot, sessionTime, alertCount }) => {
  const [safetyRating, setSafetyRating] = useState(100)
  const [totalDistance, setTotalDistance] = useState(0)

  useEffect(() => {
    const alertPenalty = alertCount * 15
    const autopilotBonus = isAutopilot ? 5 : 0
    const newRating = Math.max(0, Math.min(100, 100 - alertPenalty + autopilotBonus))
    setSafetyRating(newRating)
  }, [alertCount, isAutopilot])

  useEffect(() => {
    setTotalDistance(Math.floor(score / 8))
  }, [score])

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const getSafetyColor = (rating) => {
    if (rating >= 80) return 'text-green-400'
    if (rating >= 60) return 'text-yellow-400'
    if (rating >= 40) return 'text-orange-400'
    return 'text-red-400'
  }

  const getSafetyBgColor = (rating) => {
    if (rating >= 80) return 'bg-green-500'
    if (rating >= 60) return 'bg-yellow-500'
    if (rating >= 40) return 'bg-orange-500'
    return 'bg-red-500'
  }

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
      <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 px-6 py-4">
        <h2 className="text-xl font-semibold text-white flex items-center">
          <div className="w-6 h-6 bg-white bg-opacity-20 rounded-full flex items-center justify-center mr-3">
            <span className="text-sm">📊</span>
          </div>
          Performance Metrics
        </h2>
        <p className="text-indigo-100 text-sm mt-1">Real-time driving analytics</p>
      </div>
      
      <div className="p-6">
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
            <div className="text-sm text-blue-600 font-medium uppercase tracking-wide">Score</div>
            <div className="text-2xl font-bold text-blue-700">{Math.floor(score).toLocaleString()}</div>
            <div className="text-xs text-blue-500 mt-1">Points earned</div>
          </div>
          
          <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg border border-green-200">
            <div className="text-sm text-green-600 font-medium uppercase tracking-wide">Distance</div>
            <div className="text-2xl font-bold text-green-700">{totalDistance.toLocaleString()}m</div>
            <div className="text-xs text-green-500 mt-1">Meters traveled</div>
          </div>
          
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
            <div className="text-sm text-purple-600 font-medium uppercase tracking-wide">Session Time</div>
            <div className="text-2xl font-bold text-purple-700">{formatTime(sessionTime)}</div>
            <div className="text-xs text-purple-500 mt-1">Active driving</div>
          </div>
          
          <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-lg border border-orange-200">
            <div className="text-sm text-orange-600 font-medium uppercase tracking-wide">Safety Score</div>
            <div className={`text-2xl font-bold ${
              safetyRating >= 80 ? 'text-green-700' :
              safetyRating >= 60 ? 'text-yellow-600' :
              safetyRating >= 40 ? 'text-orange-600' : 'text-red-600'
            }`}>
              {safetyRating}%
            </div>
            <div className="text-xs text-orange-500 mt-1">Overall rating</div>
          </div>
        </div>
        
        {/* Enhanced Status Section */}
        <div className="space-y-4 pt-4 border-t border-gray-200">
          <div className="flex justify-between items-center">
            <span className="text-gray-600 font-medium">Drowsiness Events</span>
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${alertCount > 0 ? 'bg-red-500' : 'bg-green-500'}`}></div>
              <span className={`font-bold ${alertCount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {alertCount}
              </span>
            </div>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-gray-600 font-medium">Control Mode</span>
            <div className={`px-3 py-1 rounded-full text-sm font-semibold ${
              isAutopilot 
                ? 'bg-red-100 text-red-700 border border-red-200' 
                : 'bg-green-100 text-green-700 border border-green-200'
            }`}>
              {isAutopilot ? '🤖 AI AUTOPILOT' : '🚗 MANUAL'}
            </div>
          </div>
          
          {/* Safety Score Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 font-medium">Safety Performance</span>
              <span className="text-gray-500">{safetyRating}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
              <div 
                className={`h-3 rounded-full transition-all duration-1000 ${
                  safetyRating >= 80 ? 'bg-gradient-to-r from-green-500 to-green-600' :
                  safetyRating >= 60 ? 'bg-gradient-to-r from-yellow-500 to-yellow-600' :
                  safetyRating >= 40 ? 'bg-gradient-to-r from-orange-500 to-orange-600' :
                  'bg-gradient-to-r from-red-500 to-red-600'
                }`}
                style={{ width: `${safetyRating}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-xs text-gray-500">
              <span>Poor</span>
              <span>Fair</span>
              <span>Good</span>
              <span>Excellent</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default GameStats