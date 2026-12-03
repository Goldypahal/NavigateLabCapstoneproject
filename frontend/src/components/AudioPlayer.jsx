import React, { useState, useRef, useEffect } from 'react'
import { Play, Pause, RotateCcw, Volume2, Download } from 'lucide-react'

export default function AudioPlayer({ audioUrl, title = 'Shift Audio Briefing' }) {
  const audioRef = useRef(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const updateTime = () => setCurrentTime(audio.currentTime)
    const updateDuration = () => setDuration(audio.duration || 0)
    const handleEnded = () => setIsPlaying(false)

    audio.addEventListener('timeupdate', updateTime)
    audio.addEventListener('loadedmetadata', updateDuration)
    audio.addEventListener('ended', handleEnded)

    return () => {
      audio.removeEventListener('timeupdate', updateTime)
      audio.removeEventListener('loadedmetadata', updateDuration)
      audio.removeEventListener('ended', handleEnded)
    }
  }, [audioUrl])

  const togglePlay = () => {
    if (!audioRef.current) return
    if (isPlaying) {
      audioRef.current.pause()
      setIsPlaying(false)
    } else {
      audioRef.current.play()
      setIsPlaying(true)
    }
  }

  const handleRestart = () => {
    if (!audioRef.current) return
    audioRef.current.currentTime = 0
    audioRef.current.play()
    setIsPlaying(true)
  }

  const handleSeek = (e) => {
    const time = Number(e.target.value)
    if (audioRef.current) {
      audioRef.current.currentTime = time
      setCurrentTime(time)
    }
  }

  const formatTime = (secs) => {
    if (!secs || Number.isNaN(secs)) return '0:00'
    const mins = Math.floor(secs / 60)
    const rem = Math.floor(secs % 60)
    return `${mins}:${rem < 10 ? '0' : ''}${rem}`
  }

  return (
    <div className="rl-card-elevated space-y-3">
      <audio ref={audioRef} src={audioUrl} preload="metadata" />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
          <span className="font-semibold text-sm text-[var(--rl-text)]">{title}</span>
        </div>
        <a
          href={audioUrl}
          download="shift_briefing.mp3"
          className="text-xs text-[#38BDF8] hover:underline flex items-center gap-1 font-medium"
        >
          <Download className="w-3.5 h-3.5" /> Download Audio
        </a>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          className="p-2.5 bg-[#38BDF8] text-[#0B1120] rounded-full hover:bg-[#7DD3FC] transition-colors"
          aria-label={isPlaying ? 'Pause audio briefing' : 'Play audio briefing'}
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>

        <button
          type="button"
          onClick={handleRestart}
          className="p-2 text-[var(--rl-muted)] hover:text-[var(--rl-text)] rounded-full hover:bg-[var(--rl-card)] transition-colors"
          title="Restart from beginning"
          aria-label="Restart audio briefing"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <span className="text-xs font-mono text-[var(--rl-muted)] w-10 text-right">
          {formatTime(currentTime)}
        </span>

        <input
          type="range"
          min={0}
          max={duration || 100}
          value={currentTime}
          onChange={handleSeek}
          aria-label="Seek briefing audio"
          className="flex-1 h-1.5 bg-[var(--rl-border)] rounded-lg appearance-none cursor-pointer accent-[#38BDF8]"
        />

        <span className="text-xs font-mono text-[var(--rl-muted)] w-10">
          {formatTime(duration)}
        </span>
      </div>
    </div>
  )
}
