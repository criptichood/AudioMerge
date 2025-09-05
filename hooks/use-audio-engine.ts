"use client"

import { useEffect, useRef, useState } from "react"
import { AudioEngine, type PlaybackState } from "@/lib/audio-engine"
import { useProject } from "@/contexts/project-context"
import { useToast } from "@/hooks/use-toast"

interface MultiClipPlaybackState {
  playingClips: Map<string, PlaybackState>
  globalIsPlaying: boolean
}

export function useAudioEngine() {
  const { timeline, audioFiles, selectedClipId, setSelectedClipId } = useProject()
  const { toast } = useToast()
  const audioEngineRef = useRef<AudioEngine | null>(null)
  const [playbackState, setPlaybackState] = useState<PlaybackState>({
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    currentClipId: null,
  })

  const [multiClipState, setMultiClipState] = useState<MultiClipPlaybackState>({
    playingClips: new Map(),
    globalIsPlaying: false,
  })

  useEffect(() => {
    const initEngine = async () => {
      try {
        audioEngineRef.current = new AudioEngine(setPlaybackState)
        await audioEngineRef.current.init()
      } catch (error) {
        console.error("Failed to initialize audio engine:", error)
        toast({
          title: "Audio Error",
          description: "Failed to initialize audio system",
          variant: "destructive",
        })
      }
    }

    initEngine()

    return () => {
      if (audioEngineRef.current) {
        audioEngineRef.current.dispose()
      }
    }
  }, [toast])

  const getCurrentClip = () => {
    if (selectedClipId) {
      const selectedClip = timeline.find((clip) => clip.id === selectedClipId)
      if (selectedClip) {
        console.log("[v0] Playing selected clip:", selectedClip.id)
        return selectedClip
      }
    }

    if (timeline.length > 0) {
      console.log("[v0] No selection, playing first timeline clip:", timeline[0].id)
      return timeline[0]
    }

    console.log("[v0] No clips available for playback")
    return null
  }

  const getCurrentAudioFile = (clip: any) => {
    return audioFiles.find((file) => file.id === clip?.audioFileId) || null
  }

  const play = async () => {
    if (!audioEngineRef.current) return

    try {
      const clip = getCurrentClip()
      const audioFile = getCurrentAudioFile(clip)

      console.log("[v0] Play button clicked - Selected clip ID:", selectedClipId)
      console.log("[v0] Current clip:", clip?.id)
      console.log("[v0] Audio file found:", !!audioFile)

      if (!clip || !audioFile) {
        toast({
          title: "No Audio",
          description: "No audio clip selected for playback",
          variant: "destructive",
        })
        return
      }

      if (playbackState.isPlaying && playbackState.currentClipId !== clip.id) {
        audioEngineRef.current.stop()
        console.log("[v0] Stopped previous clip to play new selection")
      }

      if (playbackState.isPlaying) {
        audioEngineRef.current.pause()
      } else if (playbackState.currentTime > 0 && playbackState.currentClipId === clip.id) {
        await audioEngineRef.current.resume(clip, audioFile)
      } else {
        await audioEngineRef.current.playClip(clip, audioFile)
      }
    } catch (error) {
      console.error("Playback error:", error)
      toast({
        title: "Playback Error",
        description: "Failed to play audio",
        variant: "destructive",
      })
    }
  }

  const playClip = async (clipId: string) => {
    if (!audioEngineRef.current) return

    try {
      const clip = timeline.find((c) => c.id === clipId)
      const audioFile = getCurrentAudioFile(clip)

      if (!clip || !audioFile) {
        toast({
          title: "No Audio",
          description: "Audio clip not found",
          variant: "destructive",
        })
        return
      }

      const clipEngine = new AudioEngine((state) => {
        setMultiClipState((prev) => ({
          ...prev,
          playingClips: new Map(prev.playingClips.set(clipId, state)),
          globalIsPlaying: prev.playingClips.size > 0 || state.isPlaying,
        }))
      })

      await clipEngine.init()
      await clipEngine.playClip(clip, audioFile)

      console.log("[v0] Started simultaneous playback for clip:", clipId)
    } catch (error) {
      console.error("Clip playback error:", error)
      toast({
        title: "Playback Error",
        description: "Failed to play audio clip",
        variant: "destructive",
      })
    }
  }

  const stop = () => {
    if (audioEngineRef.current) {
      audioEngineRef.current.stop()
    }
  }

  const seek = async (time: number) => {
    if (!audioEngineRef.current) return

    try {
      const clip = getCurrentClip()
      const audioFile = getCurrentAudioFile(clip)

      if (clip && audioFile) {
        await audioEngineRef.current.seek(time, clip, audioFile)
      }
    } catch (error) {
      console.error("Seek error:", error)
      toast({
        title: "Seek Error",
        description: "Failed to seek audio",
        variant: "destructive",
      })
    }
  }

  const playTimeline = async () => {
    if (!audioEngineRef.current || timeline.length === 0) return

    try {
      await audioEngineRef.current.playTimeline(timeline, audioFiles)
    } catch (error) {
      console.error("Timeline playback error:", error)
      toast({
        title: "Playback Error",
        description: "Failed to play timeline",
        variant: "destructive",
      })
    }
  }

  const skipToNext = () => {
    if (timeline.length === 0) return

    const currentIndex = selectedClipId ? timeline.findIndex((clip) => clip.id === selectedClipId) : 0
    const nextIndex = (currentIndex + 1) % timeline.length
    setSelectedClipId(timeline[nextIndex].id)
    stop() // Stop current playback when switching clips
  }

  const skipToPrevious = () => {
    if (timeline.length === 0) return

    const currentIndex = selectedClipId ? timeline.findIndex((clip) => clip.id === selectedClipId) : 0
    const prevIndex = currentIndex === 0 ? timeline.length - 1 : currentIndex - 1
    setSelectedClipId(timeline[prevIndex].id)
    stop() // Stop current playback when switching clips
  }

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  return {
    playbackState,
    multiClipState,
    selectedClipId,
    setSelectedClipId,
    play,
    playClip,
    stop,
    seek,
    playTimeline,
    skipToNext,
    skipToPrevious,
    formatTime,
    isReady: !!audioEngineRef.current,
  }
}
