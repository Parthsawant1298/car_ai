'use client'
import { useCallback, useEffect, useRef, useState } from 'react'

const GameCanvas = ({ isDrowsy, onGameStateChange, onScoreUpdate, onPerformanceUpdate }) => {
  const canvasRef = useRef()
  const gameRef = useRef()
  const [gameState, setGameState] = useState('playing')
  const [score, setScore] = useState(0)
  const [speed, setSpeed] = useState(2)
  const [autopilotMessage, setAutopilotMessage] = useState('')
  const [speedAnimation, setSpeedAnimation] = useState('')
  const [lastSpeedAlert, setLastSpeedAlert] = useState(0)
  const [aiConfidence, setAiConfidence] = useState(100)
  const [proximityAlert, setProximityAlert] = useState('')
  const [performanceMetrics, setPerformanceMetrics] = useState({
    avgSpeed: 0,
    safetyScore: 100,
    aiInterventions: 0,
    totalDistance: 0
  })

  const game = useRef({
    canvas: null,
    ctx: null,
    car: {
      x: 400,
      y: 500,
      width: 45,
      height: 80,
      lane: 1,
      speed: 0,
      targetX: 400,
      laneTransitionProgress: 1
    },
    obstacles: [],
    keys: {
      w: false,
      a: false,
      s: false,
      d: false
    },
    lanes: [200, 400, 600],
    isAutopilot: false,
    lastObstacleTime: 0,
    gameTime: 0,
    score: 0,
    lastVoiceAlert: 0,
    lastLaneChangeVoice: 0,
    laneHistory: [],
    obstacleSpacing: 0,
    aiDecisionTimer: 0,
    trafficDensity: 0.3,
    safetyMode: true,
    aiMetrics: {
      predictiveDistance: 500,
      reactionTime: 0.1,
      confidence: 100,
      riskAssessment: 'LOW'
    },
    visualEffects: {
      particles: [],
      screenShake: 0,
      speedLines: []
    },
    performance: {
      frameCount: 0,
      lastFpsUpdate: 0,
      fps: 60,
      totalDistance: 0
    },
    initialized: false
  })

  // SIMPLIFIED VOICE SYSTEM
  const speak = useCallback((text, priority = 'normal', options = {}) => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        console.log('📢 Voice (no TTS):', text)
        return
      }

      // Cancel any ongoing speech for important messages
      if (priority === 'critical' || priority === 'high') {
        speechSynthesis.cancel()
      }
      
      // Wait a moment for cancel to complete
      setTimeout(() => {
        try {
          const utterance = new SpeechSynthesisUtterance(text)
          
          // Simple, reliable settings
          utterance.rate = priority === 'critical' ? 1.2 : 1.0
          utterance.pitch = 1.0
          utterance.volume = 0.8
          utterance.lang = 'en-US'
          
          utterance.onstart = () => {
            console.log(`🔊 Speaking: ${text}`)
            if (options.onStart) options.onStart()
          }
          
          utterance.onend = () => {
            console.log(`✅ Voice completed: ${text}`)
            if (options.onEnd) options.onEnd()
          }
          
          utterance.onerror = (e) => {
            console.error('❌ Speech error:', e.error)
            // Fallback to console log if speech fails
            console.log(`📢 Voice (fallback): ${text}`)
            if (options.onError) options.onError(e)
          }
          
          speechSynthesis.speak(utterance)
          
        } catch (innerError) {
          console.error('❌ Speech creation error:', innerError)
          console.log(`📢 Voice (fallback): ${text}`)
        }
      }, priority === 'critical' ? 50 : 100)
      
    } catch (error) {
      console.error('❌ Voice system error:', error)
      console.log(`📢 Voice (fallback): ${text}`)
    }
  }, [])

  const initGame = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    game.current.canvas = canvas
    game.current.ctx = canvas.getContext('2d')
    
    canvas.width = 800
    canvas.height = 600
    
    setGameState('playing')
    onGameStateChange(true)
    speak('System ready.', 'high')
  }, [onGameStateChange, speak])

  // PREMIUM INPUT HANDLING
  const handleKeyDown = useCallback((e) => {
    const key = e.key.toLowerCase()
    if (['w', 'a', 's', 'd'].includes(key)) {
      e.preventDefault()
      
      if (game.current.isAutopilot) {
        console.log(`🚫 Key ${key.toUpperCase()} blocked - AI Autopilot controlling vehicle`)
        return
      }
      
      game.current.keys[key] = true
      
      // Instant feedback for responsive controls
      if (key === 'w') {
        console.log('⚡ Accelerating')
      } else if (key === 's') {
        console.log('🛑 Braking')
      }
    }
  }, [])

  const handleKeyUp = useCallback((e) => {
    const key = e.key.toLowerCase()
    if (['w', 'a', 's', 'd'].includes(key)) {
      e.preventDefault()
      
      if (game.current.isAutopilot) {
        return
      }
      
      game.current.keys[key] = false
    }
  }, [])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [handleKeyDown, handleKeyUp])

  // ADVANCED AI AUTOPILOT SYSTEM
  useEffect(() => {
    console.log(`🔄 AI Co-Pilot Status: isDrowsy=${isDrowsy}, isAutopilot=${game.current.isAutopilot}`)
    
    if (isDrowsy && !game.current.isAutopilot) {
      // 🔴 DROWSINESS DETECTED = AI ENGAGEMENT
      console.log('🚨 DROWSINESS DETECTED → ACTIVATING AI CO-PILOT')
      
      game.current.isAutopilot = true
      setGameState('autopilot')
      setAutopilotMessage('🤖 AI CO-PILOT ACTIVE')
      setAiConfidence(100)
      
      // Update performance metrics (throttled)
      setPerformanceMetrics(prev => ({
        ...prev,
        aiInterventions: prev.aiInterventions + 1
      }))
      
      // Call performance update separately to avoid loops
      setTimeout(() => {
        if (onPerformanceUpdate) {
          onPerformanceUpdate({
            aiInterventions: performanceMetrics.aiInterventions + 1
          })
        }
      }, 10)
      
      speak('Drowsiness detected AI mode is turn on', 'critical', {
        onEnd: () => {
          setTimeout(() => {
            speak('Please rest while I drive safely', 'info')
          }, 1000)
        }
      })
      
      // Smooth transition - clear manual controls
      game.current.keys = { w: false, a: false, s: false, d: false }
      
      // Visual feedback timeout
      setTimeout(() => {
        if (game.current.isAutopilot) {
          setAutopilotMessage('🤖 AI DRIVING')
        }
      }, 3000)
      
    } else if (!isDrowsy && game.current.isAutopilot) {
      // 🔵 ALERTNESS RESTORED = MANUAL CONTROL
      console.log('✅ DRIVER ALERT → RETURNING MANUAL CONTROL')
      
      game.current.isAutopilot = false
      setGameState('playing')
      setAutopilotMessage('✅ MANUAL CONTROL')
      
      speak('Driver alert detected. Manual control restored', 'high', {
        onEnd: () => {
          setTimeout(() => {
            speak('You are now in control. Drive safely', 'info')
          }, 800)
        }
      })
      
      // Smooth transition back to manual
      setTimeout(() => setAutopilotMessage(''), 2500)
    }
  }, [isDrowsy, speak])

  // ADVANCED AI CAR PHYSICS ENGINE
  const updateCar = useCallback(() => {
    const car = game.current.car
    const keys = game.current.keys
    
    // Update performance metrics (throttled)
    game.current.performance.totalDistance += car.speed * 0.1
    game.current.performance.frameCount++
    
    // Only update metrics every 60 frames (1 second at 60fps) to prevent infinite loops
    if (game.current.performance.frameCount % 60 === 0) {
      const currentAvgSpeed = Math.floor((game.current.performance.avgSpeed || 0) * 0.95 + (Math.floor(car.speed * 10) * 0.05))
      game.current.performance.avgSpeed = currentAvgSpeed
      
      const updatedMetrics = {
        totalDistance: Math.floor(game.current.performance.totalDistance),
        avgSpeed: currentAvgSpeed
      }
      
      setPerformanceMetrics(prev => ({
        ...prev,
        ...updatedMetrics
      }))
      
      if (onPerformanceUpdate) {
        onPerformanceUpdate(updatedMetrics)
      }
    }
    
    if (game.current.isAutopilot) {
      // WORLD-CLASS AI AUTOPILOT SYSTEM
      const carLane = car.lane
      
      // ADVANCED PREDICTIVE OBSTACLE DETECTION
      const detectObstacles = (lookAhead = 600) => {
        return game.current.obstacles.filter(obs => 
          obs.y > car.y - lookAhead && obs.y < car.y + 150
        ).sort((a, b) => a.y - b.y)
      }
      
      const nearbyObstacles = detectObstacles(game.current.aiMetrics.predictiveDistance)
      const immediateThreats = nearbyObstacles.filter(obs => 
        obs.lane === carLane && obs.y > car.y - 350
      )
      
      // AI CONFIDENCE CALCULATION
      let confidence = 100
      if (immediateThreats.length > 0) {
        const closestThreat = immediateThreats[0]
        const distance = car.y - closestThreat.y
        confidence = Math.max(20, (distance / 350) * 100)
      }
      setAiConfidence(Math.floor(confidence))
      game.current.aiMetrics.confidence = confidence
      
      if (immediateThreats.length > 0) {
        // INTELLIGENT LANE SELECTION ALGORITHM
        const evaluateLaneSafety = (laneIndex) => {
          if (laneIndex < 0 || laneIndex > 2) return -1000
          
          let safetyScore = 100
          
          // Check obstacles in target lane
          const obstaclesInLane = nearbyObstacles.filter(obs => obs.lane === laneIndex)
          obstaclesInLane.forEach(obs => {
            const distance = car.y - obs.y
            if (distance < 300) {
              safetyScore -= (300 - distance) * 1.5
            }
          })
          
          // Prefer center lane for maneuverability
          if (laneIndex === 1) safetyScore += 25
          
          // Slight preference for staying in current lane if safe
          if (laneIndex === carLane) safetyScore += 15
          
          // Check for upcoming obstacles
          const futureObstacles = game.current.obstacles.filter(obs => 
            obs.lane === laneIndex && obs.y < car.y - 100 && obs.y > car.y - 400
          )
          safetyScore -= futureObstacles.length * 20
          
          return safetyScore
        }
        
        const laneOptions = [
          { lane: 0, safety: evaluateLaneSafety(0) },
          { lane: 1, safety: evaluateLaneSafety(1) },
          { lane: 2, safety: evaluateLaneSafety(2) }
        ].filter(option => option.safety > -1000)
         .sort((a, b) => b.safety - a.safety)
        
        if (laneOptions.length > 0) {
          const bestLane = laneOptions[0].lane
          
          if (bestLane !== carLane) {
            car.lane = bestLane
            car.targetX = game.current.lanes[bestLane]
            car.laneTransitionProgress = 0
            
            const laneNames = ['left lane', 'center lane', 'right lane']
            const now = Date.now()
            
            if (now - game.current.lastLaneChangeVoice > 2500) {
              speak(`AI changing to ${laneNames[bestLane]}`, 'high')
              game.current.lastLaneChangeVoice = now
              console.log('🤖 AI executing lane change to:', laneNames[bestLane])
              
              // Set proximity alert
              setProximityAlert(`Lane Change: ${laneNames[bestLane].toUpperCase()}`)
              setTimeout(() => setProximityAlert(''), 1500)
            }
          }
        } else {
          // Emergency braking with critical alert
          car.speed = Math.max(car.speed * 0.3, 0.8)
          const now = Date.now()
          if (now - game.current.lastVoiceAlert > 3000) {
            speak('Emergency braking activated', 'critical')
            game.current.lastVoiceAlert = now
            setProximityAlert('EMERGENCY BRAKING')
            setTimeout(() => setProximityAlert(''), 2000)
          }
        }
      }
      
      // ADVANCED SMOOTH AI LANE TRANSITIONS
      if (car.laneTransitionProgress < 1) {
        car.laneTransitionProgress += 0.08 // Smooth transition over time
        const easeOut = 1 - Math.pow(1 - car.laneTransitionProgress, 3) // Cubic easing
        const startX = game.current.lanes[car.lane === 0 ? (car.x > 400 ? 1 : 2) : (car.lane === 2 ? 1 : 0)]
        car.x = startX + (car.targetX - startX) * easeOut
      } else {
        car.x = car.targetX
      }
      
      // INTELLIGENT SPEED CONTROL
      const hasNearObstacles = immediateThreats.length > 0
      const baseAISpeed = speed * (hasNearObstacles ? 0.7 : 0.85)
      const maxAISpeed = hasNearObstacles ? 2.5 : 3.5
      
      if (distanceToTarget > 20) {
        // Reduce speed during lane changes
        car.speed = Math.max(car.speed * 0.92, 1.8)
      } else if (hasNearObstacles) {
        // Cautious speed near obstacles
        car.speed = Math.max(car.speed * 0.88, 1.5)
      } else {
        // Optimal AI cruise speed
        car.speed = Math.min(car.speed + 0.03, Math.min(baseAISpeed, maxAISpeed))
      }
      
      // Maintain minimum speed for game progression
      car.speed = Math.max(car.speed, 1.2)
    } else {
      // ADVANCED MANUAL CONTROL SYSTEM
      if (keys.w) {
        car.speed = Math.min(car.speed + 0.18, Math.max(speed, 12)) // Allow speed up to 120 km/h (12 * 10)
        
        // Advanced speed monitoring with multiple alerts
        const currentSpeed = Math.floor(car.speed * 10)
        const now = Date.now()
        
        if (currentSpeed >= 120 && now - lastSpeedAlert > 1000) { // Reduced to 1 second
          speak('Speed increase, please slow down speed', 'critical')
          setLastSpeedAlert(now)
          setSpeedAnimation('⚡ SPEED WARNING - 120 KM/H!')
          setTimeout(() => setSpeedAnimation(''), 3000)
          console.log('🚨 Speed alert triggered at 120 km/h')
        } else if (currentSpeed >= 100 && now - lastSpeedAlert > 2000) { // Reduced to 2 seconds
          speak('High speed detected', 'high')
          setLastSpeedAlert(now)
          console.log('⚠️ High speed alert at 100 km/h')
        }
      }
      if (keys.s) car.speed = Math.max(car.speed - 0.18, 0)
      
      if (keys.a && car.lane > 0) {
        car.lane--
        car.targetX = game.current.lanes[car.lane]
        car.laneTransitionProgress = 0
        keys.a = false
        
        // Manual lane change voice alert
        const laneNames = ['left lane', 'center lane', 'right lane']
        const now = Date.now()
        if (now - game.current.lastLaneChangeVoice > 2000) {
          speak(`Changing to ${laneNames[car.lane]}`, 'info')
          game.current.lastLaneChangeVoice = now
        }
      }
      if (keys.d && car.lane < 2) {
        car.lane++
        car.targetX = game.current.lanes[car.lane]
        car.laneTransitionProgress = 0
        keys.d = false
        
        // Manual lane change voice alert
        const laneNames = ['left lane', 'center lane', 'right lane']
        const now = Date.now()
        if (now - game.current.lastLaneChangeVoice > 2000) {
          speak(`Changing to ${laneNames[car.lane]}`, 'info')
          game.current.lastLaneChangeVoice = now
        }
      }
      
      // ADVANCED MANUAL OBSTACLE WARNINGS
      const carLane = car.lane
      const dangerousObstacles = game.current.obstacles.filter(obs => 
        obs.lane === carLane && obs.y > car.y - 400 && obs.y < car.y - 100
      )
      
      if (dangerousObstacles.length > 0) {
        const closestObstacle = dangerousObstacles[0]
        const distance = car.y - closestObstacle.y
        const laneNames = ['left', 'center', 'right']
        const now = Date.now()
        
        if (distance < 300 && now - game.current.lastVoiceAlert > 3000) {
          speak(`Obstacle ahead in ${laneNames[carLane]} lane`, 'high')
          game.current.lastVoiceAlert = now
          setProximityAlert(`OBSTACLE AHEAD - ${laneNames[carLane].toUpperCase()}`)
          setTimeout(() => setProximityAlert(''), 2000)
        }
      }
      
      // Enhanced manual lane transitions with smooth physics
      if (car.laneTransitionProgress < 1) {
        car.laneTransitionProgress += 0.12 // Slightly faster manual transitions
        const easeOut = 1 - Math.pow(1 - car.laneTransitionProgress, 2)
        const startX = car.x
        car.x = startX + (car.targetX - startX) * easeOut * 0.15
      } else {
        // Standard smooth transition for fine adjustments
        const targetX = game.current.lanes[car.lane]
        const distanceToTarget = Math.abs(car.x - targetX)
        const transitionSpeed = distanceToTarget > 25 ? 0.15 : 0.10
        car.x += (targetX - car.x) * transitionSpeed
      }
    }
  }, [speed, speak, lastSpeedAlert])

  // WORLD-CLASS OBSTACLE SYSTEM
  const updateObstacles = useCallback(() => {
    const now = Date.now()
    
    // SLOWER TRAFFIC GENERATION FOR TESTING
    const adjustedTrafficDensity = game.current.trafficDensity * (1 + speed * 0.05)
    const baseInterval = 5000 - (speed * 100) // Much slower spawning
    const spawnInterval = Math.max(baseInterval * (1 / adjustedTrafficDensity), 3500) // Minimum 3.5 seconds
    
    if (now - game.current.lastObstacleTime > spawnInterval) {
      // ADVANCED LANE SELECTION ALGORITHM
      let availableLanes = [0, 1, 2]
      const recentHistory = game.current.laneHistory.slice(-3)
      
      // Prevent consecutive clustering
      if (recentHistory.length >= 2) {
        const lastTwoSame = recentHistory.slice(-2)
        if (lastTwoSame[0] === lastTwoSame[1]) {
          availableLanes = availableLanes.filter(lane => lane !== lastTwoSame[0])
          console.log(`🚧 Anti-clustering: Excluded lane ${lastTwoSame[0]}`)
        }
      }
      
      // Advanced traffic distribution
      if (recentHistory.length >= 3) {
        const distribution = recentHistory.reduce((acc, lane) => {
          acc[lane] = (acc[lane] || 0) + 1
          return acc
        }, {})
        
        const mostUsedLane = Object.keys(distribution).reduce((a, b) => 
          distribution[a] > distribution[b] ? a : b
        )
        
        if (distribution[mostUsedLane] >= 2) {
          availableLanes = availableLanes.filter(lane => lane !== parseInt(mostUsedLane))
          console.log(`📊 Traffic balancing: Reduced lane ${mostUsedLane} usage`)
        }
      }
      
      // Select lane with traffic flow consideration
      const selectedLane = availableLanes[Math.floor(Math.random() * availableLanes.length)]
      const lanePositions = [200, 400, 600]
      
      // Update lane history
      game.current.laneHistory = [...game.current.laneHistory, selectedLane].slice(-4)
      
      // CREATE REALISTIC OBSTACLE
      const obstacleTypes = [
        { width: 42, height: 75, color: '#666666', type: 'car' },
        { width: 38, height: 70, color: '#888888', type: 'sedan' },
        { width: 50, height: 85, color: '#444444', type: 'suv' }
      ]
      const obstacleType = obstacleTypes[Math.floor(Math.random() * obstacleTypes.length)]
      
      game.current.obstacles.push({
        x: lanePositions[selectedLane],
        y: -120,
        width: obstacleType.width,
        height: obstacleType.height,
        lane: selectedLane,
        type: obstacleType.type,
        color: obstacleType.color,
        id: `vehicle_${now}_${selectedLane}`,
        spawnTime: now
      })
      
      game.current.lastObstacleTime = now
      console.log(`🚗 Spawned ${obstacleType.type} in lane ${selectedLane}, history: [${game.current.laneHistory.join(', ')}]`)
      
      // ADVANCED INTELLIGENT WARNING SYSTEM
      const carLane = game.current.car.lane
      if (selectedLane === carLane) {
        const laneNames = ['left lane', 'center lane', 'right lane']
        
        if (now - game.current.lastVoiceAlert > 3500) {
          if (game.current.isAutopilot) {
            speak(`AI detecting obstacle in ${laneNames[selectedLane]}`, 'high')
          } else {
            speak(`Traffic ahead in ${laneNames[selectedLane]}`, 'high')
          }
          game.current.lastVoiceAlert = now
          
          // Visual proximity alert
          setProximityAlert(`TRAFFIC - ${laneNames[selectedLane].toUpperCase()}`)
          setTimeout(() => setProximityAlert(''), 2500)
        }
      }
    }
    
    // SLOWER OBSTACLE PHYSICS FOR TESTING
    game.current.obstacles = game.current.obstacles.filter(obstacle => {
      obstacle.y += Math.max(speed * 0.5, 1.5) // Much slower obstacle speed
      
      if (obstacle.y > 700) {
        console.log(`🗑️ Removed ${obstacle.type} ${obstacle.id} from lane ${obstacle.lane}`)
        return false
      }
      return true
    })
    
    // ADVANCED SPACING ENFORCEMENT
    const sortedObstacles = game.current.obstacles.sort((a, b) => a.y - b.y)
    game.current.obstacles = sortedObstacles.filter((obstacle, index) => {
      if (index === 0) return true
      
      const prevObstacle = sortedObstacles[index - 1]
      const distance = obstacle.y - prevObstacle.y
      
      if (obstacle.lane === prevObstacle.lane && distance < 180) {
        console.log(`⚠️ Removed ${obstacle.type} ${obstacle.id} - insufficient spacing (${distance}px)`)
        return false
      }
      return true
    })
  }, [speed, speak])

  // WORLD-CLASS RENDERING ENGINE
  const draw = useCallback(() => {
    const ctx = game.current.ctx
    const canvas = game.current.canvas
    
    if (!ctx || !canvas) return
    
    // PREMIUM BACKGROUND
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height)
    gradient.addColorStop(0, '#0a0f1c')
    gradient.addColorStop(0.3, '#1a1a2e')
    gradient.addColorStop(0.7, '#16213e')
    gradient.addColorStop(1, '#0f0f1c')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    
    // PROFESSIONAL ROAD SURFACE
    const roadGradient = ctx.createLinearGradient(100, 0, 700, 0)
    roadGradient.addColorStop(0, '#2d3748')
    roadGradient.addColorStop(0.5, '#374151')
    roadGradient.addColorStop(1, '#2d3748')
    ctx.fillStyle = roadGradient
    ctx.fillRect(100, 0, 600, canvas.height)
    
    // PREMIUM ROAD EDGES
    ctx.strokeStyle = '#00d4ff'
    ctx.lineWidth = 4
    ctx.setLineDash([])
    ctx.beginPath()
    ctx.moveTo(100, 0)
    ctx.lineTo(100, canvas.height)
    ctx.moveTo(700, 0)
    ctx.lineTo(700, canvas.height)
    ctx.stroke()
    
    // ANIMATED LANE MARKERS
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 3
    ctx.setLineDash([40, 25])
    
    const dashOffset = (Date.now() / 30) % 65
    ctx.lineDashOffset = -dashOffset
    
    for (let i = 1; i < 3; i++) {
      ctx.beginPath()
      ctx.moveTo(100 + (i * 200), 0)
      ctx.lineTo(100 + (i * 200), canvas.height)
      ctx.stroke()
    }
    ctx.setLineDash([])
    
    // WORLD-CLASS CAR RENDERING
    const car = game.current.car
    const isAI = game.current.isAutopilot
    
    // Car shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
    ctx.fillRect(car.x - 25, car.y - 35, car.width + 5, car.height + 8)
    
    // Main car body with premium colors
    const carGradient = ctx.createLinearGradient(car.x - 25, car.y - 35, car.x + 20, car.y + 45)
    if (isAI) {
      carGradient.addColorStop(0, '#ff4757')
      carGradient.addColorStop(0.5, '#ff3838')
      carGradient.addColorStop(1, '#e55353')
    } else {
      carGradient.addColorStop(0, '#00d4ff')
      carGradient.addColorStop(0.5, '#0abde3')
      carGradient.addColorStop(1, '#006ba6')
    }
    ctx.fillStyle = carGradient
    ctx.fillRect(car.x - 25, car.y - 35, car.width, car.height)
    
    // Car details
    ctx.fillStyle = '#1a1a1a'
    ctx.fillRect(car.x - 20, car.y - 25, 40, 18)
    ctx.fillRect(car.x - 20, car.y + 15, 40, 18)
    
    // Wheels
    ctx.fillStyle = '#000000'
    const wheelPositions = [
      { x: car.x - 22, y: car.y - 25 },
      { x: car.x + 15, y: car.y - 25 },
      { x: car.x - 22, y: car.y + 25 },
      { x: car.x + 15, y: car.y + 25 }
    ]
    
    wheelPositions.forEach(wheel => {
      ctx.fillRect(wheel.x, wheel.y, 7, 15)
    })
    
    // Headlights
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(car.x - 18, car.y - 37, 10, 5)
    ctx.fillRect(car.x + 8, car.y - 37, 10, 5)
    
    // AI INDICATOR with premium glow
    if (isAI) {
      ctx.save()
      ctx.shadowColor = '#ff4757'
      ctx.shadowBlur = 20
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 16px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('AI', car.x, car.y + 5)
      ctx.restore()
    }
    
    // PREMIUM OBSTACLE RENDERING
    game.current.obstacles.forEach(obstacle => {
      // Obstacle shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)'
      ctx.fillRect(
        obstacle.x - obstacle.width/2 + 3,
        obstacle.y - obstacle.height/2 + 3,
        obstacle.width,
        obstacle.height
      )
      
      // Main obstacle body
      const obsGradient = ctx.createLinearGradient(
        obstacle.x - obstacle.width/2,
        obstacle.y - obstacle.height/2,
        obstacle.x + obstacle.width/2,
        obstacle.y + obstacle.height/2
      )
      
      if (obstacle.type === 'suv') {
        obsGradient.addColorStop(0, '#2c3e50')
        obsGradient.addColorStop(0.5, '#34495e')
        obsGradient.addColorStop(1, '#1a252f')
      } else if (obstacle.type === 'sedan') {
        obsGradient.addColorStop(0, '#4a4a4a')
        obsGradient.addColorStop(0.5, '#666666')
        obsGradient.addColorStop(1, '#333333')
      } else {
        obsGradient.addColorStop(0, '#555555')
        obsGradient.addColorStop(0.5, '#777777')
        obsGradient.addColorStop(1, '#444444')
      }
      
      ctx.fillStyle = obsGradient
      ctx.fillRect(
        obstacle.x - obstacle.width/2,
        obstacle.y - obstacle.height/2,
        obstacle.width,
        obstacle.height
      )
      
      // Obstacle details
      ctx.fillStyle = '#2a2a2a'
      ctx.fillRect(obstacle.x - 18, obstacle.y - 15, 36, 8)
      ctx.fillRect(obstacle.x - 18, obstacle.y + 7, 36, 8)
      
      // Obstacle wheels
      ctx.fillStyle = '#111111'
      ctx.fillRect(obstacle.x - 20, obstacle.y - 20, 6, 12)
      ctx.fillRect(obstacle.x + 14, obstacle.y - 20, 6, 12)
      ctx.fillRect(obstacle.x - 20, obstacle.y + 8, 6, 12)
      ctx.fillRect(obstacle.x + 14, obstacle.y + 8, 6, 12)
      
      // COLLISION WARNING SYSTEM
      const carLane = game.current.car.lane
      const obstacleDistance = game.current.car.y - obstacle.y
      
      if (obstacle.lane === carLane && obstacleDistance < 300 && obstacleDistance > 0) {
        const urgency = Math.max(0, (250 - obstacleDistance) / 250)
        const pulseAlpha = 0.3 + 0.5 * Math.sin(Date.now() / 150) * urgency
        
        ctx.save()
        ctx.shadowColor = `rgba(255, 0, 0, ${pulseAlpha})`
        ctx.shadowBlur = 15 + urgency * 10
        ctx.strokeStyle = '#ff0000'
        ctx.lineWidth = 3 + urgency * 2
        ctx.strokeRect(
          obstacle.x - obstacle.width/2 - 10,
          obstacle.y - obstacle.height/2 - 10,
          obstacle.width + 20,
          obstacle.height + 20
        )
        ctx.restore()
      }
    })
    
    // ADVANCED HUD SYSTEM
    const hudGradient = ctx.createLinearGradient(0, 0, 450, 0)
    hudGradient.addColorStop(0, 'rgba(0, 0, 0, 0.9)')
    hudGradient.addColorStop(0.5, 'rgba(15, 23, 42, 0.85)')
    hudGradient.addColorStop(1, 'rgba(0, 0, 0, 0.7)')
    ctx.fillStyle = hudGradient
    ctx.fillRect(15, 15, 450, 180)
    
    ctx.strokeStyle = isAI ? '#ef4444' : '#06b6d4'
    ctx.lineWidth = 3
    ctx.strokeRect(15, 15, 450, 180)
    
    // HUD Content with advanced styling
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 20px Arial'
    ctx.fillText('🚗 AI Co-Pilot System v2.0', 25, 45)
    
    // Speed display with color coding
    ctx.font = 'bold 16px Arial'
    const currentSpeed = Math.floor(game.current.car.speed * 10)
    ctx.fillStyle = currentSpeed > 120 ? '#dc2626' : currentSpeed > 100 ? '#f59e0b' : '#10b981'
    ctx.fillText(`Speed: ${currentSpeed} km/h`, 25, 75)
    
    // Mode display with enhanced styling
    ctx.fillStyle = isAI ? '#ef4444' : '#06b6d4'
    ctx.fillText(`Mode: ${isAI ? '🤖 AI CO-PILOT' : '🚗 MANUAL DRIVE'}`, 25, 100)
    
    // AI Confidence (when in AI mode)
    if (isAI) {
      ctx.fillStyle = aiConfidence > 80 ? '#10b981' : aiConfidence > 50 ? '#f59e0b' : '#ef4444'
      ctx.fillText(`AI Confidence: ${aiConfidence}%`, 25, 125)
    } else {
      ctx.fillStyle = '#ffffff'
      ctx.fillText(`Score: ${Math.floor(game.current.score || 0)}`, 25, 125)
    }
    
    // Lane and distance info
    ctx.fillStyle = '#ffffff'
    const laneNames = ['LEFT', 'CENTER', 'RIGHT']
    ctx.fillText(`Lane: ${laneNames[car.lane]}`, 25, 150)
    ctx.fillText(`Distance: ${Math.floor(performanceMetrics.totalDistance)}m`, 25, 175)
    
    // Advanced metrics display (right side)
    ctx.fillStyle = '#94a3b8'
    ctx.font = '14px Arial'
    ctx.fillText(`Avg Speed: ${Math.floor(performanceMetrics.avgSpeed)} km/h`, 280, 75)
    ctx.fillText(`Safety Score: ${performanceMetrics.safetyScore}%`, 280, 95)
    ctx.fillText(`AI Assists: ${performanceMetrics.aiInterventions}`, 280, 115)
    
    // Performance indicator
    const perfColor = performanceMetrics.safetyScore > 90 ? '#10b981' : 
                     performanceMetrics.safetyScore > 70 ? '#f59e0b' : '#ef4444'
    ctx.fillStyle = perfColor
    ctx.font = 'bold 12px Arial'
    ctx.fillText('● PERFORMANCE', 280, 135)
    
    // PREMIUM SPEEDOMETER
    const speedPercentage = currentSpeed / 120
    const meterWidth = 200
    const meterHeight = 25
    const meterX = canvas.width - meterWidth - 30
    const meterY = 30
    
    // Speedometer background
    ctx.fillStyle = '#333333'
    ctx.fillRect(meterX, meterY, meterWidth, meterHeight)
    
    // Speed bar with color coding
    let speedColor = '#00d4ff'
    if (speedPercentage > 0.75) speedColor = '#ffa502'
    if (speedPercentage > 0.85) speedColor = '#ff4757'
    
    ctx.fillStyle = speedColor
    ctx.fillRect(meterX, meterY, meterWidth * Math.min(speedPercentage, 1), meterHeight)
    
    // Speedometer border
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    ctx.strokeRect(meterX, meterY, meterWidth, meterHeight)
    
    // Remove speed warning voice - too much talking
    // if (currentSpeed > 80 && Date.now() - game.current.lastVoiceAlert > 8000) {
    //   speak('High speed warning. Slow down.', 'normal')
    //   game.current.lastVoiceAlert = Date.now()
    // }
    
    // AUTOPILOT MESSAGE DISPLAY
    if (autopilotMessage) {
      const msgWidth = 450
      const msgHeight = 90
      const msgX = (canvas.width - msgWidth) / 2
      const msgY = 100
      
      const msgGradient = ctx.createLinearGradient(msgX, msgY, msgX, msgY + msgHeight)
      if (isAI) {
        msgGradient.addColorStop(0, 'rgba(255, 71, 87, 0.95)')
        msgGradient.addColorStop(1, 'rgba(255, 56, 56, 0.95)')
      } else {
        msgGradient.addColorStop(0, 'rgba(34, 197, 94, 0.95)')
        msgGradient.addColorStop(1, 'rgba(16, 185, 129, 0.95)')
      }
      
      ctx.fillStyle = msgGradient
      ctx.fillRect(msgX, msgY, msgWidth, msgHeight)
      
      ctx.strokeStyle = isAI ? '#ffeb3b' : '#ffffff'
      ctx.lineWidth = 4
      ctx.strokeRect(msgX, msgY, msgWidth, msgHeight)
      
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 20px Arial'
      ctx.textAlign = 'center'
      ctx.fillText(autopilotMessage, canvas.width/2, msgY + msgHeight/2 + 7)
      ctx.textAlign = 'left'
    }
    
    // SPEED ANIMATION DISPLAY
    if (speedAnimation) {
      const animWidth = 380
      const animHeight = 80
      const animX = (canvas.width - animWidth) / 2
      const animY = 220
      
      const animGradient = ctx.createLinearGradient(animX, animY, animX, animY + animHeight)
      animGradient.addColorStop(0, 'rgba(239, 68, 68, 0.95)')
      animGradient.addColorStop(1, 'rgba(220, 38, 38, 0.95)')
      
      ctx.fillStyle = animGradient
      ctx.fillRect(animX, animY, animWidth, animHeight)
      
      ctx.strokeStyle = '#fbbf24'
      ctx.lineWidth = 4
      ctx.strokeRect(animX, animY, animWidth, animHeight)
      
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 20px Arial'
      ctx.textAlign = 'center'
      ctx.fillText(speedAnimation, canvas.width/2, animY + animHeight/2 + 7)
      ctx.textAlign = 'left'
    }
    
    // PROXIMITY ALERT DISPLAY
    if (proximityAlert) {
      const alertWidth = 400
      const alertHeight = 75
      const alertX = (canvas.width - alertWidth) / 2
      const alertY = 320
      
      const alertGradient = ctx.createLinearGradient(alertX, alertY, alertX, alertY + alertHeight)
      alertGradient.addColorStop(0, 'rgba(245, 158, 11, 0.95)')
      alertGradient.addColorStop(1, 'rgba(217, 119, 6, 0.95)')
      
      ctx.fillStyle = alertGradient
      ctx.fillRect(alertX, alertY, alertWidth, alertHeight)
      
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 3
      ctx.strokeRect(alertX, alertY, alertWidth, alertHeight)
      
      // Pulsing effect for critical alerts
      const pulseAlpha = 0.7 + 0.3 * Math.sin(Date.now() / 200)
      ctx.fillStyle = `rgba(255, 255, 255, ${pulseAlpha})`
      ctx.font = 'bold 18px Arial'
      ctx.textAlign = 'center'
      ctx.fillText(proximityAlert, canvas.width/2, alertY + alertHeight/2 + 6)
      ctx.textAlign = 'left'
    }
  }, [autopilotMessage, speedAnimation, proximityAlert, aiConfidence, performanceMetrics])

  // Game loop is now integrated into initialization to prevent re-renders

  // Score update system (throttled to prevent loops)
  useEffect(() => {
    const interval = setInterval(() => {
      if (onScoreUpdate && typeof game.current.score === 'number') {
        onScoreUpdate(Math.floor(game.current.score))
      }
    }, 1000) // Update every second instead of every 100ms
    
    return () => clearInterval(interval)
  }, [onScoreUpdate])

  // Game initialization (run only once)
  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas && !game.current.initialized) {
      game.current.canvas = canvas
      game.current.ctx = canvas.getContext('2d')
      canvas.width = 800
      canvas.height = 600
      game.current.initialized = true
      
      setGameState('playing')
      if (onGameStateChange) onGameStateChange(true)
      console.log('🎮 Game initialized - voice announcements ready')
      
      // Start the game loop
      const startGameLoop = () => {
        if (gameState === 'playing' || gameState === 'autopilot') {
          updateCar()
          updateObstacles()
          
          const scoreMultiplier = game.current.isAutopilot ? 0.4 : 1.0
          const speedBonus = Math.floor(game.current.car.speed * 10) > 80 ? 1.2 : 1.0
          const scoreIncrement = scoreMultiplier * speedBonus * 1.2
          
          game.current.score = (game.current.score || 0) + scoreIncrement
          setSpeed(prev => Math.min(prev + 0.003, 3.5))
          game.current.trafficDensity = Math.min(0.2 + (speed - 2) * 0.05, 0.5)
        }
        
        draw()
        gameRef.current = requestAnimationFrame(startGameLoop)
      }
      
      gameRef.current = requestAnimationFrame(startGameLoop)
    }
    
    return () => {
      if (gameRef.current) {
        cancelAnimationFrame(gameRef.current)
        gameRef.current = null
      }
    }
  }, []) // Empty dependency array to run only once

  return (
    <div className="relative w-full">
      <canvas
        ref={canvasRef}
        width={800}
        height={600}
        className="w-full max-w-5xl mx-auto rounded-3xl bg-gray-900 cursor-pointer focus:outline-none focus:ring-4 focus:ring-blue-500/50 shadow-2xl border-4 border-gradient-to-r from-blue-500 to-purple-500"
        tabIndex={0}
        onClick={() => canvasRef.current?.focus()}
        style={{ aspectRatio: '4/3' }}
      />
      
      {/* ADVANCED STATUS INDICATORS */}
      {game.current.isAutopilot && (
        <div className="absolute top-4 right-4 space-y-2">
          <div className="bg-gradient-to-r from-red-500 via-red-600 to-red-700 text-white px-6 py-3 rounded-2xl font-black animate-pulse shadow-2xl border-4 border-yellow-400">
            <span className="text-lg">🤖 AI CO-PILOT ACTIVE</span>
          </div>
          <div className={`px-4 py-2 rounded-xl font-bold text-sm shadow-lg border-2 ${
            aiConfidence > 80 ? 'bg-green-500 border-green-300 text-white' :
            aiConfidence > 50 ? 'bg-yellow-500 border-yellow-300 text-white' :
            'bg-red-500 border-red-300 text-white animate-pulse'
          }`}>
            AI Confidence: {aiConfidence}%
          </div>
        </div>
      )}
      
      {Math.floor(game.current.car.speed * 10) > 100 && (
        <div className="absolute top-4 left-4 bg-gradient-to-r from-orange-500 via-red-500 to-red-600 text-white px-6 py-3 rounded-2xl font-black animate-bounce shadow-2xl border-4 border-yellow-300">
          <span className="text-lg">⚠️ HIGH SPEED: {Math.floor(game.current.car.speed * 10)} km/h</span>
        </div>
      )}
      
      {/* PROXIMITY ALERT OVERLAY */}
      {proximityAlert && (
        <div className="absolute top-20 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 text-white px-8 py-4 rounded-2xl font-black animate-pulse shadow-2xl border-4 border-white">
          <span className="text-xl">⚠️ {proximityAlert}</span>
        </div>
      )}
      
      {/* WORLD-CLASS CONTROL PANEL */}
      <div className="mt-6 text-center">
        <div className="flex justify-center space-x-4 mb-4">
          {[
            { key: 'W', action: 'Accelerate', color: 'blue' },
            { key: 'S', action: 'Brake', color: 'red' },
            { key: 'A', action: 'Left Lane', color: 'green' },
            { key: 'D', action: 'Right Lane', color: 'purple' }
          ].map(control => (
            <div
              key={control.key}
              className={`px-4 py-2 rounded-full text-sm font-bold transition-all transform hover:scale-105 ${
                game.current.isAutopilot 
                  ? 'bg-gray-400 text-gray-600 line-through opacity-50' 
                  : `bg-${control.color}-600 text-white shadow-lg hover:bg-${control.color}-700`
              }`}
            >
              {control.key}: {control.action}
            </div>
          ))}
        </div>
        
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl px-6 py-4 shadow-lg border-2 border-blue-200">
          <p className="text-gray-700 text-lg font-semibold">
            {game.current.isAutopilot 
              ? '🤖 AI Autopilot Active - Manual Controls Disabled'
              : '🚗 Manual Control Active - Use WASD keys to drive'
            }
          </p>
          <div className="mt-3 flex justify-center space-x-6 text-sm">
            <span className="bg-blue-200 text-blue-800 px-3 py-1 rounded-full font-semibold">
              Traffic Density: {Math.floor(game.current.trafficDensity * 100)}%
            </span>
            <span className="bg-green-200 text-green-800 px-3 py-1 rounded-full font-semibold">
              Safety Mode: Active
            </span>
            <span className="bg-purple-200 text-purple-800 px-3 py-1 rounded-full font-semibold">
              AI Co-Pilot: Ready
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default GameCanvas