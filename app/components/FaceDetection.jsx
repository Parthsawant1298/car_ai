'use client'
import { useRef, useState, useEffect, useCallback } from 'react'
import * as faceapi from 'face-api.js'

const FaceDetection = ({ onDrowsinessDetected, onAlertStatusChange, isGameActive }) => {
  const videoRef = useRef()
  const canvasRef = useRef()
  const [isLoading, setIsLoading] = useState(true)
  const [modelsLoaded, setModelsLoaded] = useState(false)
  const [faceDetected, setFaceDetected] = useState(false)
  const [eyesClosedCount, setEyesClosedCount] = useState(0)
  const [eyesOpenCount, setEyesOpenCount] = useState(0)
  const [alertActive, setAlertActive] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [eyeAspectRatio, setEyeAspectRatio] = useState(0)
  const [detectionRate, setDetectionRate] = useState(0)
  const [detectionStatus, setDetectionStatus] = useState('INITIALIZING')
  
  const intervalRef = useRef()
  const modelsLoadedRef = useRef(false)
  const lastDetectionTime = useRef(0)
  const fpsCounter = useRef(0)
  const detectionStateRef = useRef({
    eyesClosed: 0,
    eyesOpen: 0,
    isAutopilot: false,
    lastEAR: 0.3,
    consecutiveDetections: 0
  })

  // WORLD-CLASS MODEL LOADING with fallback strategies
  useEffect(() => {
    const loadModels = async () => {
      try {
        setIsLoading(true)
        setDetectionStatus('LOADING AI MODELS')
        console.log('🧠 Loading world-class face detection models...')
        
        const loadModelWithFallback = async (modelLoader, modelName) => {
          const attempts = [
            { path: '/models', desc: 'static files' },
            { path: '/api/models', desc: 'API route' }
          ]
          
          for (const attempt of attempts) {
            try {
              console.log(`🔄 Loading ${modelName} from ${attempt.desc}...`)
              await modelLoader.loadFromUri(attempt.path)
              console.log(`✅ ${modelName} loaded successfully from ${attempt.desc}`)
              return true
            } catch (error) {
              console.log(`❌ ${modelName} failed from ${attempt.desc}: ${error.message}`)
            }
          }
          return false
        }
        
        const modelResults = await Promise.allSettled([
          loadModelWithFallback(faceapi.nets.tinyFaceDetector, 'TinyFaceDetector'),
          loadModelWithFallback(faceapi.nets.faceLandmark68Net, 'FaceLandmark68')
        ])
        
        const successfulLoads = modelResults.filter(result => result.status === 'fulfilled' && result.value).length
        console.log(`🎯 Model loading results: ${successfulLoads}/2 models loaded`)
        
        if (successfulLoads >= 2) {
          console.log('🚀 AI models loaded - Fast detection ready!')
          modelsLoadedRef.current = true
          setModelsLoaded(true)
          setDetectionStatus('AI READY')
        } else {
          console.log('⚠️ Using simulation mode for demo')
          modelsLoadedRef.current = false
          setModelsLoaded(false)
          setDetectionStatus('DEMO MODE')
        }
        
        setIsLoading(false)
      } catch (error) {
        console.error('💥 Model loading error:', error)
        setDetectionStatus('SIMULATION MODE')
        modelsLoadedRef.current = false
        setModelsLoaded(false)
        setIsLoading(false)
      }
    }

    loadModels()
  }, [])

  // ULTRA-FAST CAMERA INITIALIZATION
  useEffect(() => {
    let mounted = true
    
    const startCamera = async () => {
      if (!mounted) return
      
      try {
        console.log('📹 Initializing ultra-fast camera system...')
        setCameraError('')
        setDetectionStatus('STARTING CAMERA')
        
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: 'user',
            frameRate: { ideal: 30 }
          },
          audio: false
        })
        
        if (!mounted) {
          stream.getTracks().forEach(track => track.stop())
          return
        }
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          
          videoRef.current.onloadedmetadata = () => {
            if (mounted) {
              console.log('📹 Camera metadata loaded successfully')
              setDetectionStatus('CAMERA READY')
            }
          }
          
          videoRef.current.oncanplay = async () => {
            if (mounted && videoRef.current) {
              try {
                await videoRef.current.play()
                console.log('🎬 Camera streaming at optimal quality')
                
                if (canvasRef.current) {
                  const displaySize = { 
                    width: videoRef.current.videoWidth, 
                    height: videoRef.current.videoHeight 
                  }
                  faceapi.matchDimensions(canvasRef.current, displaySize)
                }
                
                setDetectionStatus('DETECTION ACTIVE')
                startWorldClassDetection()
              } catch (playError) {
                console.error('📹 Video play error:', playError)
                setCameraError('Camera initialization failed. Please refresh.')
              }
            }
          }
        }
      } catch (error) {
        console.error('📹 Camera access error:', error)
        if (mounted) {
          if (error.name === 'NotAllowedError') {
            setCameraError('Camera access denied. Please allow camera permissions.')
          } else if (error.name === 'NotFoundError') {
            setCameraError('No camera detected. Please connect a camera.')
          } else {
            setCameraError('Camera error occurred. Please check your camera.')
          }
          setDetectionStatus('CAMERA ERROR')
        }
      }
    }

    if (modelsLoaded || modelsLoadedRef.current !== undefined) {
      startCamera()
    }

    return () => {
      mounted = false
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks()
        tracks.forEach(track => track.stop())
      }
    }
  }, [modelsLoaded])

  // PERFECT SIMPLE EYE DETECTION
  const calculateEAR = (landmarks) => {
    try {
      const leftEye = landmarks.positions.slice(36, 42)
      const rightEye = landmarks.positions.slice(42, 48)
      
      const getEyeOpenness = (eye) => {
        if (eye.length < 6) return 0.25
        
        // Get the 6 key points of the eye
        const p1 = eye[1] // Top eyelid
        const p2 = eye[2] // Top eyelid 
        const p4 = eye[4] // Bottom eyelid
        const p5 = eye[5] // Bottom eyelid
        const p0 = eye[0] // Left corner
        const p3 = eye[3] // Right corner
        
        // Calculate vertical eye opening (how much the eye is open)
        const eyeHeight1 = Math.abs(p1.y - p5.y)
        const eyeHeight2 = Math.abs(p2.y - p4.y)
        const eyeWidth = Math.abs(p0.x - p3.x)
        
        if (eyeWidth < 10) return 0.25 // Too small, probably detection error
        
        // Eye aspect ratio - higher = more open
        const ear = (eyeHeight1 + eyeHeight2) / (2.0 * eyeWidth)
        return Math.max(0.05, Math.min(0.5, ear))
      }
      
      const leftEAR = getEyeOpenness(leftEye)
      const rightEAR = getEyeOpenness(rightEye)
      
      // Use the minimum (more closed eye determines state)
      const finalEAR = Math.min(leftEAR, rightEAR)
      
      // Add stability - use previous value for smoothing
      const previousEAR = detectionStateRef.current.lastEAR || 0.25
      const smoothedEAR = (previousEAR * 0.6) + (finalEAR * 0.4)
      detectionStateRef.current.lastEAR = smoothedEAR
      
      return smoothedEAR
    } catch (error) {
      console.warn('EAR calculation error:', error)
      return detectionStateRef.current.lastEAR || 0.25
    }
  }

  // LIGHTNING-FAST DETECTION SYSTEM
  const startWorldClassDetection = useCallback(() => {
    const detectFace = async () => {
      if (!videoRef.current || videoRef.current.paused || videoRef.current.ended) return
      
      const now = performance.now()
      const deltaTime = now - lastDetectionTime.current
      lastDetectionTime.current = now
      
      // Ultra-smooth FPS calculation
      if (deltaTime > 0) {
        const currentFPS = 1000 / deltaTime
        fpsCounter.current = fpsCounter.current * 0.9 + currentFPS * 0.1
        setDetectionRate(Math.round(fpsCounter.current))
      }
      
      try {
        if (modelsLoadedRef.current) {
          // FAST AI DETECTION with optimized settings
          const detections = await faceapi
            .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions({
              inputSize: 320, // Faster processing
              scoreThreshold: 0.3 // Better detection
            }))
            .withFaceLandmarks()
          
          if (detections) {
            setFaceDetected(true)
            detectionStateRef.current.consecutiveDetections++
            
            // Enhanced visual feedback
            if (canvasRef.current) {
              const displaySize = { 
                width: videoRef.current.videoWidth, 
                height: videoRef.current.videoHeight 
              }
              const resizedDetections = faceapi.resizeResults(detections, displaySize)
              
              const ctx = canvasRef.current.getContext('2d')
              ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
              
              // Premium face outline
              ctx.strokeStyle = '#00ff88'
              ctx.lineWidth = 3
              faceapi.draw.drawDetections(canvasRef.current, [resizedDetections])
              
              // SIMPLE & CLEAR EYE TRACKING
              const landmarks = resizedDetections.landmarks
              const leftEye = landmarks.positions.slice(36, 42)
              const rightEye = landmarks.positions.slice(42, 48)
              const currentEAR = calculateEAR(landmarks)
              
              setEyeAspectRatio(currentEAR)
              
              // Clear eye indicators: Blue = Open, Red = Closed
              const isEyesClosed = currentEAR < 0.18
              const eyeColor = isEyesClosed ? '#FF0000' : '#0066FF'
              
              // Draw simple eye dots - proper size
              leftEye.concat(rightEye).forEach(point => {
                // Main dot
                ctx.fillStyle = eyeColor
                ctx.beginPath()
                ctx.arc(point.x, point.y, 2, 0, 2 * Math.PI)
                ctx.fill()
                
                // Small outer ring for visibility
                ctx.strokeStyle = '#FFFFFF'
                ctx.lineWidth = 1
                ctx.beginPath()
                ctx.arc(point.x, point.y, 3, 0, 2 * Math.PI)
                ctx.stroke()
              })
            }
            
            // PERFECT EYE STATE DETECTION
            const ear = calculateEAR(detections.landmarks)
            
            // More sensitive threshold for better detection
            const EAR_THRESHOLD = 0.18  // More sensitive threshold
            const CLOSED_FRAMES = 25    // 2.5 seconds at 10fps
            const OPEN_FRAMES = 25      // 2.5 seconds at 10fps
            
            // Better eye state detection with hysteresis
            const isCurrentlyEyesClosed = ear < EAR_THRESHOLD
            
            if (isCurrentlyEyesClosed) {
              // EYES CLOSED - Count towards autopilot
              detectionStateRef.current.eyesOpen = 0
              detectionStateRef.current.eyesClosed++
              
              setEyesClosedCount(detectionStateRef.current.eyesClosed)
              setEyesOpenCount(0)
              
              if (detectionStateRef.current.eyesClosed >= CLOSED_FRAMES && !detectionStateRef.current.isAutopilot) {
                detectionStateRef.current.isAutopilot = true
                
                requestAnimationFrame(() => {
                  setAlertActive(true)
                  onDrowsinessDetected(true)
                  onAlertStatusChange(true)
                  playPremiumAlertSound()
                })
              }
            } else {
              // EYES OPEN - Count towards manual
              detectionStateRef.current.eyesClosed = 0
              
              if (detectionStateRef.current.isAutopilot) {
                detectionStateRef.current.eyesOpen++
                setEyesOpenCount(detectionStateRef.current.eyesOpen)
                
                if (detectionStateRef.current.eyesOpen >= OPEN_FRAMES) {
                  detectionStateRef.current.isAutopilot = false
                  detectionStateRef.current.eyesOpen = 0
                  
                  requestAnimationFrame(() => {
                    setAlertActive(false)
                    onDrowsinessDetected(false)
                    onAlertStatusChange(false)
                  })
                }
              } else {
                setEyesOpenCount(0)
              }
              setEyesClosedCount(0)
            }
          } else {
            setFaceDetected(false)
            detectionStateRef.current.consecutiveDetections = 0
            setEyesClosedCount(0)
            setEyesOpenCount(0)
          }
        } else {
          // PREMIUM SIMULATION MODE
          const hasVideoStream = videoRef.current.srcObject && !videoRef.current.paused
          
          if (hasVideoStream) {
            setFaceDetected(true)
            
            const simulationRate = 0.04 // 4% chance for realistic patterns
            
            if (Math.random() < simulationRate) {
              // Simulate closed eyes
              detectionStateRef.current.eyesOpen = 0
              detectionStateRef.current.eyesClosed++
              
              console.log(`[SIM] 🔴 CLOSED: ${detectionStateRef.current.eyesClosed}/3`)
              setEyesClosedCount(detectionStateRef.current.eyesClosed)
              
              if (detectionStateRef.current.eyesClosed >= 3 && !detectionStateRef.current.isAutopilot) {
                console.log('[SIM] 🚨 ENGAGING AI AUTOPILOT!')
                detectionStateRef.current.isAutopilot = true
                
                requestAnimationFrame(() => {
                  setAlertActive(true)
                  onDrowsinessDetected(true)
                  onAlertStatusChange(true)
                  playPremiumAlertSound()
                })
              }
            } else {
              // Simulate open eyes
              detectionStateRef.current.eyesClosed = 0
              
              if (detectionStateRef.current.isAutopilot) {
                detectionStateRef.current.eyesOpen++
                console.log(`[SIM] 🔵 OPEN: ${detectionStateRef.current.eyesOpen}/2`)
                setEyesOpenCount(detectionStateRef.current.eyesOpen)
                
                if (detectionStateRef.current.eyesOpen >= 2) {
                  console.log('[SIM] ✅ RESTORING MANUAL CONTROL!')
                  detectionStateRef.current.isAutopilot = false
                  detectionStateRef.current.eyesOpen = 0
                  
                  requestAnimationFrame(() => {
                    setAlertActive(false)
                    onDrowsinessDetected(false)
                    onAlertStatusChange(false)
                  })
                }
              } else {
                setEyesOpenCount(0)
              }
              setEyesClosedCount(0)
            }
            
            // Realistic EAR simulation
            setEyeAspectRatio(detectionStateRef.current.isAutopilot ? 0.16 + Math.random() * 0.04 : 0.25 + Math.random() * 0.08)
          } else {
            setFaceDetected(false)
          }
        }
      } catch (error) {
        console.error('🚨 Detection error:', error)
        setFaceDetected(false)
      }
    }

    // OPTIMIZED DETECTION FREQUENCY
    if (isGameActive && !intervalRef.current) {
      intervalRef.current = setInterval(detectFace, 100) // 10 FPS for smooth and stable detection
      console.log('🚀 Fast detection system activated at 10 FPS')
    } else if (!isGameActive && intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
      console.log('⏸️ Detection system paused')
    }
  }, [isGameActive, onDrowsinessDetected, onAlertStatusChange])

  // Premium alert sound system
  const playPremiumAlertSound = () => {
    try {
      if (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)()
        
        // Create sophisticated beep pattern
        const playTone = (frequency, startTime, duration) => {
          const oscillator = audioContext.createOscillator()
          const gainNode = audioContext.createGain()
          
          oscillator.connect(gainNode)
          gainNode.connect(audioContext.destination)
          
          oscillator.frequency.value = frequency
          oscillator.type = 'sine'
          gainNode.gain.setValueAtTime(0, startTime)
          gainNode.gain.linearRampToValueAtTime(0.3, startTime + 0.01)
          gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + duration)
          
          oscillator.start(startTime)
          oscillator.stop(startTime + duration)
        }
        
        const now = audioContext.currentTime
        playTone(880, now, 0.2)        // High tone
        playTone(660, now + 0.25, 0.2) // Lower tone
        
        setTimeout(() => {
          audioContext.close().catch(console.warn)
        }, 1000)
      }
    } catch (error) {
      console.error('🔊 Audio error:', error)
    }
  }

  // Start detection when ready
  useEffect(() => {
    if (isGameActive && videoRef.current && !videoRef.current.paused) {
      startWorldClassDetection()
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [isGameActive, startWorldClassDetection])

  const retryCamera = async () => {
    setCameraError('')
    setIsLoading(true)
    setDetectionStatus('RETRYING CAMERA')
    
    // Force reload models and camera
    setModelsLoaded(false)
    setTimeout(() => setModelsLoaded(true), 500)
  }

  if (isLoading) {
    return (
      <div className="w-full h-80 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl flex items-center justify-center border-2 border-blue-300 shadow-lg">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-600 mx-auto mb-4"></div>
            <div className="absolute inset-0 rounded-full h-16 w-16 border-r-4 border-l-4 border-blue-300 animate-pulse mx-auto"></div>
          </div>
          <p className="text-gray-900 text-xl font-bold mb-2">🧠 Initializing AI Co-Pilot</p>
          <p className="text-blue-600 text-sm font-medium">{detectionStatus}</p>
          <div className="mt-4 bg-blue-100 rounded-full px-4 py-2">
            <span className="text-blue-800 text-xs font-semibold">World-Class Detection System Loading...</span>
          </div>
        </div>
      </div>
    )
  }

  if (cameraError) {
    return (
      <div className="w-full h-80 bg-gradient-to-br from-red-50 to-pink-100 rounded-xl flex items-center justify-center border-2 border-red-300 shadow-lg">
        <div className="text-center">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-4 mx-auto border-4 border-red-200">
            <span className="text-red-600 text-3xl">📷</span>
          </div>
          <p className="text-gray-900 text-xl font-bold mb-2">Camera Access Required</p>
          <p className="text-gray-600 text-sm mb-6 max-w-sm">{cameraError}</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button 
              onClick={retryCamera}
              className="px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all font-bold shadow-lg transform hover:scale-105"
            >
              🔄 Retry Camera
            </button>
            <button 
              onClick={() => window.location.reload()}
              className="px-8 py-3 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-lg hover:from-gray-700 hover:to-gray-800 transition-all font-bold shadow-lg transform hover:scale-105"
            >
              🔄 Refresh Page
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative w-full">
      <div className="relative">
        <video
          ref={videoRef}
          width="640"
          height="360"
          autoPlay
          muted
          playsInline
          className="w-full h-80 object-cover rounded-2xl border-4 border-gradient-to-r from-blue-400 to-purple-400 shadow-2xl"
          style={{ backgroundColor: '#000' }}
        />
        <canvas
          ref={canvasRef}
          width="640"
          height="360"
          className="absolute top-0 left-0 w-full h-80 rounded-2xl pointer-events-none"
          style={{ backgroundColor: 'transparent' }}
        />
        
        {/* PREMIUM STATUS OVERLAYS */}
        <div className="absolute top-4 left-4 flex flex-col space-y-2">
          <div className={`bg-gradient-to-r ${modelsLoadedRef.current ? 'from-green-500 to-emerald-600' : 'from-orange-500 to-yellow-600'} bg-opacity-95 backdrop-blur-sm px-4 py-2 rounded-full border-2 border-white shadow-lg`}>
            <span className="text-white text-sm font-bold">
              {modelsLoadedRef.current ? '🧠 AI ACTIVE' : '🎮 SIMULATION'}
            </span>
          </div>
          
          {faceDetected && (
            <div className="bg-gradient-to-r from-blue-500 to-cyan-600 bg-opacity-95 backdrop-blur-sm px-4 py-2 rounded-full border-2 border-white shadow-lg">
              <span className="text-white text-sm font-bold">👤 FACE TRACKED</span>
            </div>
          )}
          
          <div className="bg-gradient-to-r from-purple-500 to-pink-600 bg-opacity-95 backdrop-blur-sm px-4 py-2 rounded-full border-2 border-white shadow-lg">
            <span className="text-white text-sm font-bold">{detectionStatus}</span>
          </div>
        </div>
        
        <div className="absolute top-4 right-4 flex flex-col space-y-2">
          {/* PERFORMANCE METRICS */}
          <div className="bg-gradient-to-r from-green-600 to-teal-700 bg-opacity-95 backdrop-blur-sm px-4 py-2 rounded-lg border-2 border-white shadow-lg">
            <span className="text-white text-sm font-mono font-bold">{detectionRate} FPS</span>
          </div>
          
          {/* EYE ASPECT RATIO */}
          {eyeAspectRatio > 0 && (
            <div className={`bg-gradient-to-r backdrop-blur-sm px-4 py-2 rounded-lg border-2 border-white shadow-lg ${
              eyeAspectRatio < 0.23 ? 'from-red-500 to-pink-600' : 'from-blue-500 to-cyan-600'
            }`}>
              <span className="text-white text-sm font-mono font-bold">
                EAR: {eyeAspectRatio.toFixed(3)}
              </span>
            </div>
          )}
          
          {/* EYE STATE COUNTERS */}
          {(eyesClosedCount > 0 || eyesOpenCount > 0) && (
            <div className={`bg-gradient-to-r backdrop-blur-sm px-4 py-2 rounded-lg border-2 border-white shadow-lg ${
              eyesClosedCount > 0 ? 'from-orange-500 to-red-600' : 'from-green-500 to-emerald-600'
            }`}>
              <span className="text-white text-sm font-mono font-bold">
                {eyesClosedCount > 0 
                  ? `😴 ${eyesClosedCount}/25`
                  : `👀 ${eyesOpenCount}/25`
                }
              </span>
            </div>
          )}
          
          {/* AUTOPILOT INDICATOR */}
          {alertActive && (
            <div className="bg-gradient-to-r from-red-600 to-red-700 border-4 border-yellow-400 px-6 py-3 rounded-xl animate-pulse shadow-2xl">
              <span className="text-white text-base font-black">🚨 AI AUTOPILOT</span>
            </div>
          )}
        </div>
      </div>
      
      {/* WORLD-CLASS STATUS GRID */}
      <div className="mt-6 grid grid-cols-2 gap-4">
        <div className={`p-6 rounded-xl border-2 transition-all duration-300 shadow-lg ${
          faceDetected 
            ? 'bg-gradient-to-br from-green-50 to-emerald-100 border-green-300' 
            : 'bg-gradient-to-br from-red-50 to-pink-100 border-red-300'
        }`}>
          <div className="flex items-center">
            <div className={`w-4 h-4 rounded-full mr-4 transition-all duration-300 shadow-lg ${
              faceDetected ? 'bg-green-500 animate-pulse' : 'bg-red-500'
            }`}></div>
            <span className={`text-lg font-bold ${
              faceDetected ? 'text-green-800' : 'text-red-800'
            }`}>
              {faceDetected ? '✅ Face Detected' : '🔍 Scanning...'}
            </span>
          </div>
        </div>
        
        <div className={`p-6 rounded-xl border-2 transition-all duration-300 shadow-lg ${
          alertActive 
            ? 'bg-gradient-to-br from-red-50 to-pink-100 border-red-300 animate-pulse' 
            : 'bg-gradient-to-br from-green-50 to-emerald-100 border-green-300'
        }`}>
          <div className="flex items-center">
            <div className={`w-4 h-4 rounded-full mr-4 transition-all duration-300 shadow-lg ${
              alertActive ? 'bg-red-500 animate-bounce' : 'bg-green-500'
            }`}></div>
            <span className={`text-lg font-bold ${
              alertActive ? 'text-red-800' : 'text-green-800'
            }`}>
              {alertActive ? '🤖 AI CONTROLLING' : '🚗 DRIVER ACTIVE'}
            </span>
          </div>
        </div>
      </div>
      
      {/* WORLD-CLASS SYSTEM INFO */}
      <div className="mt-6 p-6 bg-gradient-to-r from-blue-50 to-purple-100 rounded-xl border-2 border-blue-200 shadow-lg">
        <div className="text-center">
          <div className="text-lg text-gray-800 font-bold mb-2">
            {modelsLoadedRef.current 
              ? "🧠 AI Computer Vision • Ultra-Responsive Eye Tracking"
              : "🎮 Advanced Simulation • Realistic Driver Monitoring"
            }
          </div>
          <div className="text-sm text-gray-600 mb-3">
            {modelsLoadedRef.current 
              ? "Close eyes for 3 seconds to trigger autopilot • Open eyes for 3 seconds to restore control"
              : "Demo mode with automatic detection patterns"
            }
          </div>
          <div className="flex justify-center space-x-4 text-xs">
            <span className="bg-blue-200 text-blue-800 px-3 py-1 rounded-full font-semibold">
              Detection Rate: {detectionRate} FPS
            </span>
            <span className="bg-green-200 text-green-800 px-3 py-1 rounded-full font-semibold">
              Status: {detectionStatus}
            </span>
            <span className="bg-purple-200 text-purple-800 px-3 py-1 rounded-full font-semibold">
              Mode: {modelsLoadedRef.current ? 'AI' : 'Simulation'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default FaceDetection