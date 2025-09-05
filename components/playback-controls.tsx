"use client"

import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Play, Pause, Square, SkipBack, SkipForward } from "lucide-react"
import { useAudioEngine } from "@/hooks/use-audio-engine"

export function PlaybackControls() {
  const { playbackState, play, stop, seek, skipToPrevious, skipToNext, formatTime, isReady } = useAudioEngine()

  const handleSeek = (value: number[]) => {
    seek(value[0])
  }

  const seekPercentage = playbackState.duration > 0 ? (playbackState.currentTime / playbackState.duration) * 100 : 0

  return (
    <div className="space-y-4">
      {/* Playback Controls */}
      <div className="flex items-center justify-center gap-4">
        <Button variant="outline" size="sm" onClick={skipToPrevious} disabled={!isReady}>
          <SkipBack className="w-4 h-4" />
        </Button>
        <Button
          size="sm"
          className="bg-primary hover:bg-primary/90 text-primary-foreground"
          onClick={play}
          disabled={!isReady}
        >
          {playbackState.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </Button>
        <Button variant="outline" size="sm" onClick={stop} disabled={!isReady}>
          <Square className="w-4 h-4" />
        </Button>
        <Button variant="outline" size="sm" onClick={skipToNext} disabled={!isReady}>
          <SkipForward className="w-4 h-4" />
        </Button>
      </div>

      {/* Time Display and Seek Bar */}
      <div className="flex items-center justify-center gap-4">
        <span className="font-mono text-sm text-muted-foreground min-w-[3rem]">
          {formatTime(playbackState.currentTime)}
        </span>
        <div className="flex-1 max-w-md">
          <Slider
            value={[playbackState.currentTime]}
            onValueChange={handleSeek}
            max={playbackState.duration || 100}
            min={0}
            step={0.1}
            className="w-full"
            disabled={!isReady || playbackState.duration === 0}
          />
          <div className="w-full h-2 bg-muted rounded-full mt-1 relative overflow-hidden">
            <div
              className="h-2 bg-accent rounded-full transition-all duration-100"
              style={{ width: `${seekPercentage}%` }}
            />
          </div>
        </div>
        <span className="font-mono text-sm text-muted-foreground min-w-[3rem]">
          {formatTime(playbackState.duration)}
        </span>
      </div>

      {/* Status */}
      {playbackState.currentClipId && (
        <div className="text-center text-xs text-muted-foreground">Playing: {playbackState.currentClipId}</div>
      )}
    </div>
  )
}
