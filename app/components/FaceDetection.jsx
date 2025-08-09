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

  // ULTRA-SIMPLE MODEL LOADING
  useEffect(() => {
    const loadModels = async () => {
      setIsLoading(true)
      setDetectionStatus('LOADING MODELS')
      console.log('🧠 Starting model loading...')
      
      try {
        // Just load the basic models we need
        console.log('📥 Loading models from /models...')
        
        await faceapi.nets.tinyFaceDetector.loadFromUri('/models')
        console.log('✅ TinyFaceDetector loaded')
        
        await faceapi.nets.faceLandmark68Net.loadFromUri('/models') 
        console.log('✅ FaceLandmark68Net loaded')
        
        // Simple check
        if (faceapi.nets.tinyFaceDetector.params && faceapi.nets.faceLandmark68Net.params) {
          console.log('🎉 Both models loaded successfully!')
          modelsLoadedRef.current = true
          setModelsLoaded(true)
          setDetectionStatus('AI READY')
        } else {
          throw new Error('Models did not initialize properly')
        }
        
      } catch (error) {
        console.error('❌ Failed to load models:', error.message)
        console.log('⚠️ Running in simulation mode')
        modelsLoadedRef.current = false
        setModelsLoaded(false)
        setDetectionStatus('SIMULATION MODE')
      }
      
      setIsLoading(false)
    }

    // Start loading immediately
    loadModels()
  }, [])

  // SIMPLIFIED CAMERA SETUP
  useEffect(() => {
    let mounted = true
    let stream = null
    
    const startCamera = async () => {
      if (!mounted) return
      
      try {
        console.log('📹 Requesting camera access...')
        setCameraError('')
        setDetectionStatus('REQUESTING CAMERA')
        
        // Request camera with basic settings
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: 'user'
          },
          audio: false
        })
        
        if (!mounted || !videoRef.current) {
          stream.getTracks().forEach(track => track.stop())
          return
        }
        
        console.log('✅ Camera access granted')
        videoRef.current.srcObject = stream
        setDetectionStatus('CAMERA CONNECTED')
        
        // Simple play handler
        const handleCanPlay = async () => {
          if (!mounted || !videoRef.current) return
          
          try {
            console.log('📹 Starting video playback...')
            await videoRef.current.play()
            console.log('🎬 Video playing successfully')
            setDetectionStatus('CAMERA ACTIVE')
            
            // Start detection after a short delay
            setTimeout(() => {
              if (mounted) {
                console.log('🚀 Starting face detection...')
                setDetectionStatus('DETECTION ACTIVE')
                startDetection()
              }
            }, 1000)
            
          } catch (playError) {
            console.error('❌ Video play failed:', playError)
            setCameraError('Failed to start video. Please refresh and allow camera.')
          }
        }
        
        videoRef.current.addEventListener('canplay', handleCanPlay, { once: true })
        videoRef.current.addEventListener('loadedmetadata', () => {
          console.log(`📐 Video dimensions: ${videoRef.current.videoWidth}x${videoRef.current.videoHeight}`)
        })
        
      } catch (error) {
        console.error('❌ Camera initialization failed:', error)
        if (mounted) {
          if (error.name === 'NotAllowedError') {
            setCameraError('Camera access denied. Please allow camera access and refresh the page.')
          } else if (error.name === 'NotFoundError') {
            setCameraError('No camera found. Please connect a camera and refresh.')
          } else {
            setCameraError('Camera error: ' + error.message)
          }
          setDetectionStatus('CAMERA ERROR')
        }
      }
    }

    // Start camera immediately when component mounts
    startCamera()

    return () => {
      mounted = false
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
      if (stream) {
        stream.getTracks().forEach(track => track.stop())
      }
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks()
        tracks.forEach(track => track.stop())
      }
    }
  }, [])

  // PERFECT EYE DETECTION ALGORITHM
  const calculateEAR = (landmarks) => {
    try {
      const leftEye = landmarks.positions.slice(36, 42)
      const rightEye = landmarks.positions.slice(42, 48)
      
      const getEyeOpenness = (eye) => {
        if (eye.length < 6) return 0.30
        
        const p0 = eye[0], p1 = eye[1], p2 = eye[2]
        const p3 = eye[3], p4 = eye[4], p5 = eye[5]
        
        const eyeHeight1 = Math.abs(p1.y - p5.y)
        const eyeHeight2 = Math.abs(p2.y - p4.y)
        const eyeWidth = Math.abs(p0.x - p3.x)
        
        if (eyeWidth < 5 || eyeWidth > 80) return detectionStateRef.current.lastEAR || 0.30
        
        const ear = (eyeHeight1 + eyeHeight2) / (2.0 * eyeWidth)
        return Math.max(0.05, Math.min(0.6, ear))
      }
      
      const leftEAR = getEyeOpenness(leftEye)
      const rightEAR = getEyeOpenness(rightEye)
      const rawEAR = Math.min(leftEAR, rightEAR)
      
      // Smooth temporal filtering
      const previousEAR = detectionStateRef.current.lastEAR || 0.30
      const smoothedEAR = (previousEAR * 0.7) + (rawEAR * 0.3)
      
      detectionStateRef.current.lastEAR = smoothedEAR
      return smoothedEAR
    } catch (error) {
      return detectionStateRef.current.lastEAR || 0.30
    }
  }

  // PERFECT DETECTION SYSTEM
  const startDetection = useCallback(() => {
    const detectFace = async () => {
      if (!videoRef.current || videoRef.current.paused || videoRef.current.readyState < 2) return
      
      const now = performance.now()
      const deltaTime = now - lastDetectionTime.current
      lastDetectionTime.current = now
      
      if (deltaTime > 0) {
        const currentFPS = 1000 / deltaTime
        fpsCounter.current = fpsCounter.current * 0.9 + currentFPS * 0.1
        setDetectionRate(Math.round(fpsCounter.current))
      }
      
      try {
        let detections = null
        
        // Try AI detection first if models are loaded
        if (modelsLoadedRef.current && 
            videoRef.current && 
            videoRef.current.videoWidth > 0 && 
            videoRef.current.videoHeight > 0 &&
            videoRef.current.readyState >= 2) {
          
          try {
            detections = await faceapi
              .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions({
                inputSize: 416,
                scoreThreshold: 0.5  // Higher threshold for better accuracy
              }))
              .withFaceLandmarks()
              
            if (detections) {
              console.log('🎯 AI face detection successful')
            }
          } catch (detectionError) {
            console.warn('❌ AI detection failed:', detectionError.message)
            detections = null
          }
        }
        
        if (detections && detections.landmarks) {
          setFaceDetected(true)
          detectionStateRef.current.consecutiveDetections++
          
          // Visual feedback
          if (canvasRef.current && videoRef.current) {
            // Set canvas dimensions to match video
            canvasRef.current.width = videoRef.current.videoWidth
            canvasRef.current.height = videoRef.current.videoHeight
            
            const displaySize = { 
              width: videoRef.current.videoWidth, 
              height: videoRef.current.videoHeight 
            }
            const resizedDetections = faceapi.resizeResults(detections, displaySize)
            
            const ctx = canvasRef.current.getContext('2d')
            ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
            
            // Face outline
            ctx.strokeStyle = '#00ff88'
            ctx.lineWidth = 3
            faceapi.draw.drawDetections(canvasRef.current, [resizedDetections])
            
            // Eye tracking
            const landmarks = resizedDetections.landmarks
            const leftEye = landmarks.positions.slice(36, 42)
            const rightEye = landmarks.positions.slice(42, 48)
            const currentEAR = calculateEAR(landmarks)
            
            setEyeAspectRatio(currentEAR)
            
            // Eye dots
            const isEyesClosed = currentEAR < 0.25
            const eyeColor = isEyesClosed ? '#FF0000' : '#00FF00'
            
            leftEye.concat(rightEye).forEach(point => {
              ctx.fillStyle = eyeColor
              ctx.beginPath()
              ctx.arc(point.x, point.y, 4, 0, 2 * Math.PI)
              ctx.fill()
              
              ctx.strokeStyle = '#FFFFFF'
              ctx.lineWidth = 2
              ctx.beginPath()
              ctx.arc(point.x, point.y, 6, 0, 2 * Math.PI)
              ctx.stroke()
            })
          }
          
          // EYE STATE DETECTION
          const ear = calculateEAR(detections.landmarks)
          const EAR_THRESHOLD = 0.25
          const CLOSED_FRAMES = 60  // 3 seconds at 20fps
          const OPEN_FRAMES = 20    // 1 second at 20fps
          
          // Initialize adaptive threshold if needed
          const adaptiveThreshold = EAR_THRESHOLD
          const isCurrentlyEyesClosed = ear < adaptiveThreshold
          
          if (isCurrentlyEyesClosed) {
            detectionStateRef.current.eyesOpen = 0
            detectionStateRef.current.eyesClosed++
            
            setEyesClosedCount(detectionStateRef.current.eyesClosed)
            setEyesOpenCount(0)
            
            if (detectionStateRef.current.eyesClosed >= CLOSED_FRAMES && !detectionStateRef.current.isAutopilot) {
              detectionStateRef.current.isAutopilot = true
              setAlertActive(true)
              onDrowsinessDetected(true)
              onAlertStatusChange(true)
              console.log('🤖 AI MODE ACTIVATED')
            }
          } else {
            detectionStateRef.current.eyesClosed = 0
            
            if (detectionStateRef.current.isAutopilot) {
              detectionStateRef.current.eyesOpen++
              setEyesOpenCount(detectionStateRef.current.eyesOpen)
              
              if (detectionStateRef.current.eyesOpen >= OPEN_FRAMES) {
                detectionStateRef.current.isAutopilot = false
                detectionStateRef.current.eyesOpen = 0
                setAlertActive(false)
                onDrowsinessDetected(false)
                onAlertStatusChange(false)
                console.log('👁️ MANUAL MODE RESTORED')
              }
            } else {
              setEyesOpenCount(0)
            }
            setEyesClosedCount(0)
          }
        } else {
          // SIMULATION MODE - Always show as face detected if camera is working
          const hasCamera = videoRef.current && videoRef.current.srcObject
          setFaceDetected(hasCamera)
          
          if (hasCamera) {
            // Simulate EAR values
            const simulatedEAR = 0.28 + Math.sin(Date.now() / 1000) * 0.05
            setEyeAspectRatio(simulatedEAR)
            
            // Simple simulation - random drowsiness
            if (Math.random() < 0.005 && !detectionStateRef.current.isAutopilot) { // Very rare random trigger
              console.log('🎭 Simulating drowsiness detection')
              detectionStateRef.current.eyesClosed = 60 // Instant trigger
              detectionStateRef.current.isAutopilot = true
              setAlertActive(true)
              onDrowsinessDetected(true)
              onAlertStatusChange(true)
              setEyesClosedCount(60)
            } else if (detectionStateRef.current.isAutopilot && Math.random() < 0.02) {
              console.log('🎭 Simulating eyes open - returning to manual')
              detectionStateRef.current.isAutopilot = false
              detectionStateRef.current.eyesClosed = 0
              setAlertActive(false)
              onDrowsinessDetected(false)
              onAlertStatusChange(false)
              setEyesClosedCount(0)
              setEyesOpenCount(0)
            }
          }
        }
      } catch (error) {
        console.error('Detection error:', error)
        setFaceDetected(false)
      }
    }

    if (isGameActive && !intervalRef.current) {
      intervalRef.current = setInterval(detectFace, 50) // 20 FPS
      console.log('🚀 Detection started at 20 FPS')
    } else if (!isGameActive && intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [isGameActive, onDrowsinessDetected, onAlertStatusChange])

  useEffect(() => {
    startDetection()
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [startDetection])

  if (isLoading) {
    return (
      <div className="w-full h-80 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl flex items-center justify-center border-2 border-blue-300 shadow-lg">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-900 text-xl font-bold mb-2">🧠 Loading AI</p>
          <p className="text-blue-600 text-sm font-medium">{detectionStatus}</p>
        </div>
      </div>
    )
  }

  if (cameraError) {
    return (
      <div className="w-full h-80 bg-gradient-to-br from-red-50 to-pink-100 rounded-xl flex items-center justify-center border-2 border-red-300 shadow-lg">
        <div className="text-center">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-4 mx-auto">
            <span className="text-red-600 text-3xl">📷</span>
          </div>
          <p className="text-gray-900 text-xl font-bold mb-2">Camera Required</p>
          <p className="text-gray-600 text-sm mb-6">{cameraError}</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold"
          >
            🔄 Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full">
      <div className="relative">
        <video
          ref={videoRef}
          width="640"
          height="360"
          autoPlay
          muted
          playsInline
          controls={false}
          style={{
            transform: 'scaleX(-1)', // Mirror the video like a selfie camera
            backgroundColor: '#000000'
          }}
          className="w-full h-80 object-cover rounded-2xl border-4 border-blue-400 shadow-2xl"
        />
        <canvas
          ref={canvasRef}
          width="640"
          height="360"
          style={{
            transform: 'scaleX(-1)' // Mirror canvas to match video
          }}
          className="absolute top-0 left-0 w-full h-80 rounded-2xl pointer-events-none"
        />
        
        {/* STATUS OVERLAYS */}
        <div className="absolute top-4 left-4 flex flex-col space-y-2">
          <div className={`px-3 py-1 rounded-full text-white text-sm font-bold ${modelsLoadedRef.current ? 'bg-green-500' : 'bg-orange-500'}`}>
            {modelsLoadedRef.current ? '🧠 AI ACTIVE' : '🎮 SIMULATION'}
          </div>
          
          {faceDetected && (
            <div className="px-3 py-1 rounded-full bg-blue-500 text-white text-sm font-bold">
              👤 FACE DETECTED
            </div>
          )}
        </div>
        
        <div className="absolute top-4 right-4 flex flex-col space-y-2">
          <div className="px-3 py-1 rounded-lg bg-green-600 text-white text-sm font-bold">
            {detectionRate} FPS
          </div>
          
          {eyeAspectRatio > 0 && (
            <div className={`px-3 py-1 rounded-lg text-white text-sm font-bold ${
              eyeAspectRatio < 0.25 ? 'bg-red-500 animate-pulse' : 'bg-green-500'
            }`}>
              EAR: {eyeAspectRatio.toFixed(3)} {eyeAspectRatio < 0.25 ? '😴' : '👁️'}
            </div>
          )}
          
          {(eyesClosedCount > 0 || eyesOpenCount > 0) && (
            <div className={`px-3 py-1 rounded-lg text-white text-sm font-bold ${
              eyesClosedCount > 0 ? 'bg-orange-500' : 'bg-green-500'
            }`}>
              {eyesClosedCount > 0 
                ? `😴 ${eyesClosedCount}/60`
                : `👁️ ${eyesOpenCount}/20`
              }
            </div>
          )}
          
          {alertActive && (
            <div className="px-4 py-2 rounded-xl bg-red-600 text-white font-black animate-pulse">
              🚨 AI ACTIVE
            </div>
          )}
        </div>
      </div>
      
      {/* STATUS GRID */}
      <div className="mt-4 grid grid-cols-2 gap-4">
        <div className={`p-4 rounded-xl border-2 shadow-lg ${
          faceDetected 
            ? 'bg-green-50 border-green-300' 
            : 'bg-red-50 border-red-300'
        }`}>
          <div className="flex items-center">
            <div className={`w-3 h-3 rounded-full mr-3 ${
              faceDetected ? 'bg-green-500 animate-pulse' : 'bg-red-500'
            }`}></div>
            <span className={`font-bold ${
              faceDetected ? 'text-green-800' : 'text-red-800'
            }`}>
              {faceDetected ? '✅ Face Found' : '🔍 Searching...'}
            </span>
          </div>
        </div>
        
        <div className={`p-4 rounded-xl border-2 shadow-lg ${
          alertActive 
            ? 'bg-red-50 border-red-300 animate-pulse' 
            : 'bg-green-50 border-green-300'
        }`}>
          <div className="flex items-center">
            <div className={`w-3 h-3 rounded-full mr-3 ${
              alertActive ? 'bg-red-500 animate-bounce' : 'bg-green-500'
            }`}></div>
            <span className={`font-bold ${
              alertActive ? 'text-red-800' : 'text-green-800'
            }`}>
              {alertActive ? '🤖 AI DRIVING' : '🚗 MANUAL'}
            </span>
          </div>
        </div>
      </div>
      
      {/* DEBUG & INSTRUCTIONS */}
      <div className="mt-4 space-y-4">
        <div className="p-4 bg-gray-50 rounded-xl border-2 border-gray-200">
          <div className="flex justify-between items-center mb-2">
            <h4 className="font-bold text-gray-800">🔧 System Status</h4>
            <button
              onClick={() => window.location.reload()}
              className="px-3 py-1 bg-blue-600 text-white text-xs rounded-lg hover:bg-blue-700"
            >
              🔄 Reload
            </button>
          </div>
          <div className="text-sm text-gray-700 space-y-1">
            <p><strong>Status:</strong> <span className={detectionStatus === 'AI READY' ? 'text-green-600' : detectionStatus === 'SIMULATION MODE' ? 'text-orange-600' : 'text-blue-600'}>{detectionStatus}</span></p>
            <p><strong>Models:</strong> {modelsLoadedRef.current ? <span className="text-green-600">✅ AI Models Loaded</span> : <span className="text-red-600">❌ Using Simulation</span>}</p>
            <p><strong>Camera:</strong> {videoRef.current?.srcObject ? <span className="text-green-600">✅ Live Feed Active</span> : <span className="text-red-600">❌ No Video Stream</span>}</p>
            <p><strong>Detection:</strong> {detectionRate} FPS • EAR: {eyeAspectRatio.toFixed(3)}</p>
            <p><strong>Face:</strong> {faceDetected ? <span className="text-green-600">✅ Detected</span> : <span className="text-gray-500">🔍 Searching...</span>}</p>
          </div>
        </div>
        
        <div className="p-4 bg-blue-50 rounded-xl border-2 border-blue-200">
          <div className="flex justify-between items-center mb-2">
            <h4 className="font-bold text-blue-800">🎯 Instructions</h4>
            <button
              onClick={() => {
                console.log('🧪 Manual AI test triggered')
                detectionStateRef.current.isAutopilot = !detectionStateRef.current.isAutopilot
                const isAI = detectionStateRef.current.isAutopilot
                setAlertActive(isAI)
                onDrowsinessDetected(isAI)
                onAlertStatusChange(isAI)
                setEyesClosedCount(isAI ? 60 : 0)
                setEyesOpenCount(isAI ? 0 : 0)
              }}
              className="px-3 py-1 bg-purple-600 text-white text-xs rounded-lg hover:bg-purple-700"
            >
              🧪 Test AI
            </button>
          </div>
          <div className="text-sm text-blue-700 space-y-1">
            <p>• Allow camera access when prompted</p>
            <p>• Position face clearly in camera view</p>
            <p>• Close eyes for 3 seconds = AI Co-Pilot ON</p>
            <p>• Open eyes for 1 second = Manual control</p>
            <p>• Use "Test AI" button to manually toggle</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default FaceDetection