'use client'
import { useEffect, useState } from 'react'

const AlertPanel = ({ isAlert, alertType, onDismiss }) => {
  // No visual popup - just handle beep sound when alert is triggered
  useEffect(() => {
    if (isAlert) {
      // Only play beep sound, no visual popup
      playBeepSound()
      console.log('🔊 Beep alert triggered - no popup shown')
      
      // Auto-dismiss after sound
      setTimeout(() => {
        onDismiss()
      }, 100)
    }
  }, [isAlert, onDismiss])

  const playBeepSound = () => {
    try {
      if (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)()
        const oscillator = audioContext.createOscillator()
        const gainNode = audioContext.createGain()
        
        oscillator.connect(gainNode)
        gainNode.connect(audioContext.destination)
        
        // Create alert beep pattern
        oscillator.frequency.value = 800
        oscillator.type = 'sine'
        gainNode.gain.setValueAtTime(0.4, audioContext.currentTime)
        
        oscillator.start()
        oscillator.stop(audioContext.currentTime + 0.3)
        
        // Play second beep
        setTimeout(() => {
          const osc2 = audioContext.createOscillator()
          const gain2 = audioContext.createGain()
          
          osc2.connect(gain2)
          gain2.connect(audioContext.destination)
          
          osc2.frequency.value = 1000
          osc2.type = 'sine'
          gain2.gain.setValueAtTime(0.4, audioContext.currentTime)
          
          osc2.start()
          osc2.stop(audioContext.currentTime + 0.3)
          
          setTimeout(() => {
            audioContext.close().catch(console.warn)
          }, 500)
        }, 200)
      }
    } catch (error) {
      console.error('Beep sound error:', error)
    }
  }

  // Return null - no visual popup
  return null
}

export default AlertPanel