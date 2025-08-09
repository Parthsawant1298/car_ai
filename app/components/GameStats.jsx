'use client'
import { useEffect, useState } from 'react'

const GameStats = ({ score, isAutopilot, sessionTime, alertCount, avgSpeed = 0, aiInterventions = 0, totalDistance = 0 }) => {
  const [safetyRating, setSafetyRating] = useState(100)
  const [efficiency, setEfficiency] = useState(100)
  const [reactionTime, setReactionTime] = useState(0.3)
  const [performanceGrade, setPerformanceGrade] = useState('A+')
  const [isAnimating, setIsAnimating] = useState(false)

  useEffect(() => {
    setIsAnimating(true)
    setTimeout(() => setIsAnimating(false), 1000)
    
    // Advanced Safety Rating Calculation
    const alertPenalty = alertCount * 12
    const speedPenalty = avgSpeed > 100 ? (avgSpeed - 100) * 0.3 : 0
    const aiBonus = aiInterventions > 0 ? Math.min(aiInterventions * 2, 10) : 0
    const consistencyBonus = sessionTime > 60 ? 5 : 0
    
    const newSafetyRating = Math.max(0, Math.min(100, 100 - alertPenalty - speedPenalty + aiBonus + consistencyBonus))
    setSafetyRating(newSafetyRating)
    
    // Efficiency Calculation
    const speedEfficiency = avgSpeed > 0 ? Math.min((avgSpeed / 80) * 100, 100) : 50
    const alertEfficiency = Math.max(0, 100 - (alertCount * 20))
    const overallEfficiency = Math.floor((speedEfficiency + alertEfficiency) / 2)
    setEfficiency(overallEfficiency)
    
    // Reaction Time Simulation
    const baseReactionTime = 0.25
    const alertPenaltyTime = alertCount * 0.05
    const fatiguePenalty = sessionTime > 300 ? 0.1 : 0
    const newReactionTime = Math.min(1.0, baseReactionTime + alertPenaltyTime + fatiguePenalty)
    setReactionTime(newReactionTime)
    
    // Performance Grade
    const overallScore = (newSafetyRating + overallEfficiency) / 2
    let grade = 'F'
    if (overallScore >= 95) grade = 'A+'
    else if (overallScore >= 90) grade = 'A'
    else if (overallScore >= 85) grade = 'A-'
    else if (overallScore >= 80) grade = 'B+'
    else if (overallScore >= 75) grade = 'B'
    else if (overallScore >= 70) grade = 'B-'
    else if (overallScore >= 65) grade = 'C+'
    else if (overallScore >= 60) grade = 'C'
    else if (overallScore >= 55) grade = 'C-'
    else if (overallScore >= 50) grade = 'D'
    
    setPerformanceGrade(grade)
  }, [alertCount, isAutopilot, avgSpeed, aiInterventions, sessionTime])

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

  const getGradeColor = (grade) => {
    if (grade.startsWith('A')) return 'from-green-500 to-emerald-600'
    if (grade.startsWith('B')) return 'from-blue-500 to-cyan-600'
    if (grade.startsWith('C')) return 'from-yellow-500 to-orange-500'
    if (grade.startsWith('D')) return 'from-orange-500 to-red-500'
    return 'from-red-500 to-red-700'
  }

  return (
    <div className="bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden transform transition-all duration-300 hover:shadow-3xl">
      <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-purple-700 px-6 py-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 via-purple-600/20 to-pink-600/20 animate-gradient-x"></div>
        <h2 className="text-xl font-bold text-white flex items-center relative z-10">
          <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center mr-3 animate-pulse">
            <span className="text-sm">📊</span>
          </div>
          AI Co-Pilot Analytics
        </h2>
        <p className="text-purple-100 text-sm mt-1 relative z-10">Advanced performance monitoring system</p>
      </div>
      
      <div className="p-6 space-y-6">
        {/* Performance Grade Display */}
        <div className="text-center mb-6">
          <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br ${getGradeColor(performanceGrade)} shadow-lg ${isAnimating ? 'animate-bounce' : ''}`}>
            <span className="text-3xl font-black text-white">{performanceGrade}</span>
          </div>
          <div className="mt-2 text-lg font-bold text-gray-800">Overall Performance</div>
          <div className="text-sm text-gray-500">Based on safety, efficiency & consistency</div>
        </div>

        {/* Primary Metrics Grid */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-gradient-to-br from-blue-50 via-blue-50 to-cyan-100 p-5 rounded-2xl border-2 border-blue-200 shadow-lg transform transition-all duration-300 hover:scale-105">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm text-blue-600 font-bold uppercase tracking-wide">Score</div>
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                <span className="text-white text-sm">🏆</span>
              </div>
            </div>
            <div className="text-3xl font-black text-blue-700 mb-1">{Math.floor(score).toLocaleString()}</div>
            <div className="text-xs text-blue-600 font-medium">Points earned</div>
          </div>
          
          <div className="bg-gradient-to-br from-green-50 via-green-50 to-emerald-100 p-5 rounded-2xl border-2 border-green-200 shadow-lg transform transition-all duration-300 hover:scale-105">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm text-green-600 font-bold uppercase tracking-wide">Distance</div>
              <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                <span className="text-white text-sm">🛣️</span>
              </div>
            </div>
            <div className="text-3xl font-black text-green-700 mb-1">{Math.floor(totalDistance).toLocaleString()}m</div>
            <div className="text-xs text-green-600 font-medium">Distance traveled</div>
          </div>
          
          <div className="bg-gradient-to-br from-purple-50 via-purple-50 to-pink-100 p-5 rounded-2xl border-2 border-purple-200 shadow-lg transform transition-all duration-300 hover:scale-105">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm text-purple-600 font-bold uppercase tracking-wide">Avg Speed</div>
              <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center">
                <span className="text-white text-sm">⚡</span>
              </div>
            </div>
            <div className="text-3xl font-black text-purple-700 mb-1">{Math.floor(avgSpeed)}</div>
            <div className="text-xs text-purple-600 font-medium">km/h average</div>
          </div>
          
          <div className="bg-gradient-to-br from-amber-50 via-amber-50 to-orange-100 p-5 rounded-2xl border-2 border-amber-200 shadow-lg transform transition-all duration-300 hover:scale-105">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm text-amber-600 font-bold uppercase tracking-wide">Safety</div>
              <div className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center">
                <span className="text-white text-sm">🛡️</span>
              </div>
            </div>
            <div className={`text-3xl font-black mb-1 ${
              safetyRating >= 80 ? 'text-green-600' :
              safetyRating >= 60 ? 'text-yellow-600' :
              safetyRating >= 40 ? 'text-orange-600' : 'text-red-600'
            }`}>
              {safetyRating}%
            </div>
            <div className="text-xs text-amber-600 font-medium">Safety rating</div>
          </div>
        </div>

        {/* Secondary Metrics */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-gradient-to-r from-slate-50 to-slate-100 p-4 rounded-xl border border-slate-200">
            <div className="text-xs text-slate-600 font-semibold uppercase">Session</div>
            <div className="text-xl font-bold text-slate-700">{formatTime(sessionTime)}</div>
          </div>
          <div className="bg-gradient-to-r from-cyan-50 to-cyan-100 p-4 rounded-xl border border-cyan-200">
            <div className="text-xs text-cyan-600 font-semibold uppercase">Efficiency</div>
            <div className="text-xl font-bold text-cyan-700">{efficiency}%</div>
          </div>
          <div className="bg-gradient-to-r from-rose-50 to-rose-100 p-4 rounded-xl border border-rose-200">
            <div className="text-xs text-rose-600 font-semibold uppercase">Reaction</div>
            <div className="text-xl font-bold text-rose-700">{reactionTime.toFixed(2)}s</div>
          </div>
        </div>
        
        {/* Advanced Status Section */}
        <div className="space-y-6 pt-6 border-t-2 border-gradient-to-r from-gray-200 via-purple-200 to-gray-200">
          {/* Real-time Status Cards */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gradient-to-br from-red-50 to-pink-100 p-4 rounded-xl border-2 border-red-200 shadow-md">
              <div className="flex items-center space-x-3">
                <div className={`w-4 h-4 rounded-full shadow-lg ${alertCount > 0 ? 'bg-red-500 animate-pulse' : 'bg-green-500'}`}></div>
                <div>
                  <div className="text-sm font-bold text-gray-700">Drowsiness Events</div>
                  <div className={`text-2xl font-black ${alertCount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {alertCount}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-indigo-50 to-blue-100 p-4 rounded-xl border-2 border-indigo-200 shadow-md">
              <div className="flex items-center space-x-3">
                <div className="text-2xl">{isAutopilot ? '🤖' : '🚗'}</div>
                <div>
                  <div className="text-sm font-bold text-gray-700">Control Mode</div>
                  <div className={`text-lg font-black ${isAutopilot ? 'text-red-600' : 'text-green-600'}`}>
                    {isAutopilot ? 'AI CO-PILOT' : 'MANUAL'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* AI Interventions Display */}
          {aiInterventions > 0 && (
            <div className="bg-gradient-to-r from-purple-100 to-pink-100 p-4 rounded-xl border-2 border-purple-200 shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center">
                    <span className="text-white text-lg">🤖</span>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-purple-700">AI Interventions</div>
                    <div className="text-xs text-purple-600">Times AI took control for safety</div>
                  </div>
                </div>
                <div className="text-3xl font-black text-purple-600">{aiInterventions}</div>
              </div>
            </div>
          )}
          
          {/* Enhanced Safety & Efficiency Bars */}
          <div className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-bold text-gray-700">Safety Performance</span>
                <span className="text-lg font-black text-gray-800">{safetyRating}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden shadow-inner">
                <div 
                  className={`h-4 rounded-full transition-all duration-1000 relative ${
                    safetyRating >= 90 ? 'bg-gradient-to-r from-green-400 via-green-500 to-green-600' :
                    safetyRating >= 75 ? 'bg-gradient-to-r from-blue-400 via-blue-500 to-blue-600' :
                    safetyRating >= 60 ? 'bg-gradient-to-r from-yellow-400 via-yellow-500 to-orange-500' :
                    safetyRating >= 40 ? 'bg-gradient-to-r from-orange-400 via-orange-500 to-red-500' :
                    'bg-gradient-to-r from-red-400 via-red-500 to-red-600'
                  } ${isAnimating ? 'animate-pulse' : ''}`}
                  style={{ width: `${safetyRating}%` }}
                >
                  <div className="absolute inset-0 bg-white/20 animate-shimmer"></div>
                </div>
              </div>
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Critical</span>
                <span>Poor</span>
                <span>Good</span>
                <span>Excellent</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-bold text-gray-700">Driving Efficiency</span>
                <span className="text-lg font-black text-gray-800">{efficiency}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden shadow-inner">
                <div 
                  className={`h-4 rounded-full transition-all duration-1000 relative ${
                    efficiency >= 90 ? 'bg-gradient-to-r from-cyan-400 via-cyan-500 to-blue-500' :
                    efficiency >= 75 ? 'bg-gradient-to-r from-blue-400 via-indigo-500 to-purple-500' :
                    efficiency >= 60 ? 'bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500' :
                    'bg-gradient-to-r from-orange-400 via-red-500 to-red-600'
                  } ${isAnimating ? 'animate-pulse' : ''}`}
                  style={{ width: `${efficiency}%` }}
                >
                  <div className="absolute inset-0 bg-white/20 animate-shimmer"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default GameStats