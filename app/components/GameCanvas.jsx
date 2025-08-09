'use client'
import { useCallback, useEffect, useRef, useState } from 'react'

const GameCanvas = ({ isDrowsy, onGameStateChange, onScoreUpdate }) => {
  const canvasRef = useRef()
  const gameRef = useRef()
  const [gameState, setGameState] = useState('playing')
  const [score, setScore] = useState(0)
  const [speed, setSpeed] = useState(2)
  const [autopilotMessage, setAutopilotMessage] = useState('')

  const game = useRef({
    canvas: null,
    ctx: null,
    car: {
      x: 400,
      y: 500,
      width: 45,
      height: 80,
      lane: 1,
      speed: 0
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
    safetyMode: true
  })

  // WORLD-CLASS VOICE SYSTEM
  const speak = useCallback((text, priority = 'normal') => {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        // Clear previous speech for high priority alerts
        if (priority === 'high') {
          speechSynthesis.cancel()
        }
        
        setTimeout(() => {
          const utterance = new SpeechSynthesisUtterance(text)
          utterance.rate = 1.3
          utterance.pitch = priority === 'high' ? 1.2 : 1.0
          utterance.volume = priority === 'high' ? 0.9 : 0.7
          utterance.lang = 'en-US'
          
          utterance.onstart = () => console.log(`🔊 Speaking (${priority}):`, text)
          utterance.onerror = (e) => console.warn('🔊 Speech error:', e)
          
          speechSynthesis.speak(utterance)
        }, priority === 'high' ? 10 : 50)
      }
    } catch (error) {
      console.warn('🔊 Speech synthesis error:', error)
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

  // WORLD-CLASS AUTOPILOT TRANSITIONS
  useEffect(() => {
    console.log(`🔄 Autopilot status check: isDrowsy=${isDrowsy}, isAutopilot=${game.current.isAutopilot}`)
    
    if (isDrowsy && !game.current.isAutopilot) {
      // 🔴 EYES CLOSED = INSTANT AI ENGAGEMENT
      console.log('🚨 EYES CLOSED DETECTED → ENGAGING AI AUTOPILOT')
      
      game.current.isAutopilot = true
      setGameState('autopilot')
      setAutopilotMessage('🤖 AI MODE')
      speak('AI mode.', 'high')
      
      // Clear all manual controls
      game.current.keys = { w: false, a: false, s: false, d: false }
      
      setTimeout(() => {
        if (game.current.isAutopilot) {
          setAutopilotMessage('🤖 AI MODE')
        }
      }, 2500)
      
    } else if (!isDrowsy && game.current.isAutopilot) {
      // 🔵 EYES OPEN = INSTANT MANUAL RESTORATION
      console.log('✅ EYES OPEN DETECTED → RESTORING MANUAL CONTROL')
      
      game.current.isAutopilot = false
      setGameState('playing')
      setAutopilotMessage('✅ MANUAL MODE')
      speak('Manual mode.', 'high')
      
      setTimeout(() => setAutopilotMessage(''), 2000)
    }
  }, [isDrowsy, speak])

  // WORLD-CLASS CAR PHYSICS
  const updateCar = useCallback(() => {
    const car = game.current.car
    const keys = game.current.keys
    
    if (game.current.isAutopilot) {
      // ADVANCED AI AUTOPILOT SYSTEM
      const carLane = car.lane
      
      // PREDICTIVE OBSTACLE DETECTION
      const detectObstacles = (lookAhead = 400) => {
        return game.current.obstacles.filter(obs => 
          obs.y > car.y - lookAhead && obs.y < car.y + 100
        ).sort((a, b) => a.y - b.y)
      }
      
      const nearbyObstacles = detectObstacles(450)
      const immediateThreats = nearbyObstacles.filter(obs => 
        obs.lane === carLane && obs.y > car.y - 280
      )
      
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
            const laneNames = ['left', 'center', 'right']
            
            const now = Date.now()
            if (now - game.current.lastLaneChangeVoice > 3000) {
              speak(`AI lane change`, 'normal')
              game.current.lastLaneChangeVoice = now
              console.log('🤖 AI lane change executed:', laneNames[bestLane])
            }
          }
        } else {
          // Emergency braking
          car.speed = Math.max(car.speed * 0.4, 1.0)
          const now = Date.now()
          if (now - game.current.lastVoiceAlert > 4000) {
            speak('AI braking', 'normal')
            game.current.lastVoiceAlert = now
          }
        }
      }
      
      // SMOOTH AI LANE TRANSITIONS
      const targetX = [200, 400, 600][car.lane]
      const distanceToTarget = Math.abs(car.x - targetX)
      const laneTransitionSpeed = distanceToTarget > 30 ? 0.18 : 0.12
      car.x += (targetX - car.x) * laneTransitionSpeed
      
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
      // ENHANCED MANUAL CONTROL
      if (keys.w) car.speed = Math.min(car.speed + 0.18, speed)
      if (keys.s) car.speed = Math.max(car.speed - 0.18, 0)
      
      if (keys.a && car.lane > 0) {
        car.lane--
        keys.a = false
        // Remove manual lane change voice - too much talking
        // const now = Date.now()
        // if (now - game.current.lastLaneChangeVoice > 1000) {
        //   speak('Moving to left lane', 'normal')
        //   game.current.lastLaneChangeVoice = now
        // }
      }
      if (keys.d && car.lane < 2) {
        car.lane++
        keys.d = false
        // Remove manual lane change voice - too much talking
        // const now = Date.now()
        // if (now - game.current.lastLaneChangeVoice > 1000) {
        //   speak('Moving to right lane', 'normal')
        //   game.current.lastLaneChangeVoice = now
        // }
      }
      
      // Enhanced manual lane transitions
      const targetX = game.current.lanes[car.lane]
      const distanceToTarget = Math.abs(car.x - targetX)
      const transitionSpeed = distanceToTarget > 25 ? 0.15 : 0.10
      car.x += (targetX - car.x) * transitionSpeed
    }
  }, [speed, speak])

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
      
      // INTELLIGENT WARNING SYSTEM
      const carLane = game.current.car.lane
      if (selectedLane === carLane) {
        const laneNames = ['left', 'center', 'right']
        
        if (now - game.current.lastVoiceAlert > 4000) {
          speak(`Obstacle ${laneNames[selectedLane]}`, 'normal')
          game.current.lastVoiceAlert = now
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
    
    // PREMIUM HUD SYSTEM
    const hudGradient = ctx.createLinearGradient(0, 0, 400, 0)
    hudGradient.addColorStop(0, 'rgba(0, 0, 0, 0.8)')
    hudGradient.addColorStop(1, 'rgba(0, 0, 0, 0.6)')
    ctx.fillStyle = hudGradient
    ctx.fillRect(20, 20, 350, 140)
    
    ctx.strokeStyle = isAI ? '#ff4757' : '#00d4ff'
    ctx.lineWidth = 3
    ctx.strokeRect(20, 20, 350, 140)
    
    // HUD Content
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 22px Arial'
    ctx.fillText('🏁 Smart Drive AI Co-Pilot', 30, 50)
    
    ctx.font = '16px Arial'
    const currentSpeed = Math.floor(game.current.car.speed * 10)
    ctx.fillStyle = currentSpeed > 100 ? '#ff4757' : '#00d4ff'
    ctx.fillText(`Speed: ${currentSpeed} km/h`, 30, 80)
    
    ctx.fillStyle = isAI ? '#ff4757' : '#00d4ff'
    ctx.fillText(`Mode: ${isAI ? '🤖 AI AUTOPILOT' : '🚗 MANUAL'}`, 30, 105)
    
    ctx.fillStyle = '#ffffff'
    ctx.fillText(`Score: ${Math.floor(game.current.score || 0)}`, 30, 130)
    ctx.fillText(`Lane: ${car.lane === 0 ? 'LEFT' : car.lane === 1 ? 'CENTER' : 'RIGHT'}`, 30, 155)
    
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
  }, [autopilotMessage])

  // WORLD-CLASS GAME LOOP
  const gameLoop = useCallback(() => {
    if (gameState === 'playing' || gameState === 'autopilot') {
      updateCar()
      updateObstacles()
      
      // Enhanced score system
      const scoreMultiplier = game.current.isAutopilot ? 0.4 : 1.0
      const speedBonus = Math.floor(game.current.car.speed * 10) > 80 ? 1.2 : 1.0
      const scoreIncrement = scoreMultiplier * speedBonus * 1.2
      
      game.current.score = (game.current.score || 0) + scoreIncrement
      
      // Slower speed increase for testing
      setSpeed(prev => Math.min(prev + 0.003, 3.5))
      
      // Slower traffic density adjustment
      game.current.trafficDensity = Math.min(0.2 + (speed - 2) * 0.05, 0.5)
    }
    
    draw()
    gameRef.current = requestAnimationFrame(gameLoop)
  }, [gameState, updateCar, updateObstacles, draw, speed])

  // Score update system
  useEffect(() => {
    const interval = setInterval(() => {
      onScoreUpdate(game.current.score || 0)
    }, 100)
    
    return () => clearInterval(interval)
  }, [onScoreUpdate])

  // Game initialization
  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas) {
      game.current.canvas = canvas
      game.current.ctx = canvas.getContext('2d')
      canvas.width = 800
      canvas.height = 600
      
      setGameState('playing')
      onGameStateChange(true)
      // Only speak once on first load - remove repeated initialization
      console.log('🎮 Game initialized - voice announcements ready')
      
      gameRef.current = requestAnimationFrame(gameLoop)
    }
    
    return () => {
      if (gameRef.current) {
        cancelAnimationFrame(gameRef.current)
      }
    }
  }, [gameLoop, onGameStateChange, speak])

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
      
      {/* PREMIUM STATUS INDICATORS */}
      {game.current.isAutopilot && (
        <div className="absolute top-4 right-4 bg-gradient-to-r from-red-500 via-red-600 to-red-700 text-white px-6 py-3 rounded-2xl font-black animate-pulse shadow-2xl border-4 border-yellow-400">
          <span className="text-lg">🤖 AI AUTOPILOT ACTIVE</span>
        </div>
      )}
      
      {Math.floor(game.current.car.speed * 10) > 100 && (
        <div className="absolute top-4 left-4 bg-gradient-to-r from-orange-500 via-red-500 to-red-600 text-white px-6 py-3 rounded-2xl font-black animate-bounce shadow-2xl border-4 border-yellow-300">
          <span className="text-lg">⚠️ HIGH SPEED WARNING</span>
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