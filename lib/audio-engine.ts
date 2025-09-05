import type { TimelineClip, AudioFile } from "@/types/audio"

export interface PlaybackState {
  isPlaying: boolean
  currentTime: number
  duration: number
  currentClipId: string | null
}

export class AudioEngine {
  private audioContext: AudioContext | null = null
  private currentSource: AudioBufferSourceNode | null = null
  private gainNode: GainNode | null = null
  private startTime = 0
  private pauseTime = 0
  private isInitialized = false
  private isSwitchingClipsRef = false
  private playbackState: PlaybackState = {
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    currentClipId: null,
  }
  private onStateChange?: (state: PlaybackState) => void
  private animationFrameId: number | null = null

  constructor(onStateChange?: (state: PlaybackState) => void) {
    this.onStateChange = onStateChange
  }

  async init(): Promise<void> {
    if (this.isInitialized) return

    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      this.gainNode = this.audioContext.createGain()
      this.gainNode.connect(this.audioContext.destination)
      this.isInitialized = true
    } catch (error) {
      console.error("Failed to initialize audio context:", error)
      throw new Error("Audio context initialization failed")
    }
  }

  private updatePlaybackState(updates: Partial<PlaybackState>): void {
    this.playbackState = { ...this.playbackState, ...updates }
    this.onStateChange?.(this.playbackState)
  }

  private startTimeTracking(): void {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId)
    }

    const updateTime = () => {
      if (this.playbackState.isPlaying && this.audioContext) {
        const elapsed = this.audioContext.currentTime - this.startTime + this.pauseTime
        this.updatePlaybackState({ currentTime: Math.min(elapsed, this.playbackState.duration) })

        if (elapsed >= this.playbackState.duration) {
          this.stop()
          return
        }
      }

      if (this.playbackState.isPlaying) {
        this.animationFrameId = requestAnimationFrame(updateTime)
      }
    }

    this.animationFrameId = requestAnimationFrame(updateTime)
  }

  private stopTimeTracking(): void {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId)
      this.animationFrameId = null
    }
  }

  async loadAudioBuffer(audioFile: AudioFile): Promise<AudioBuffer> {
    if (!this.audioContext) throw new Error("Audio context not initialized")

    const arrayBuffer = await audioFile.blob.arrayBuffer()
    return await this.audioContext.decodeAudioData(arrayBuffer)
  }

  async playClip(clip: TimelineClip, audioFile: AudioFile): Promise<void> {
    if (!this.audioContext || !this.gainNode) {
      throw new Error("Audio engine not initialized")
    }

    if (this.isSwitchingClipsRef) return

    try {
      this.isSwitchingClipsRef = true

      // Stop current playback
      if (this.currentSource) {
        this.currentSource.stop()
        this.currentSource.disconnect()
      }

      // Load and decode audio
      const audioBuffer = await this.loadAudioBuffer(audioFile)

      // Create new source
      this.currentSource = this.audioContext.createBufferSource()
      this.currentSource.buffer = audioBuffer

      // Apply volume
      this.gainNode.gain.value = clip.volume

      // Apply fade effects if needed
      if (clip.fadeIn) {
        this.gainNode.gain.setValueAtTime(0, this.audioContext.currentTime)
        this.gainNode.gain.linearRampToValueAtTime(clip.volume, this.audioContext.currentTime + 0.5)
      }

      // Connect nodes
      this.currentSource.connect(this.gainNode)

      // Calculate playback parameters
      const startOffset = clip.startTimeInSource + this.pauseTime
      const duration = clip.endTimeInSource - clip.startTimeInSource
      const remainingDuration = Math.max(0, duration - this.pauseTime)

      // Start playback
      this.currentSource.start(0, startOffset, remainingDuration)
      this.startTime = this.audioContext.currentTime

      // Update state
      this.updatePlaybackState({
        isPlaying: true,
        duration: duration,
        currentClipId: clip.id,
      })

      // Handle fade out
      if (clip.fadeOut && remainingDuration > 0.5) {
        const fadeOutStart = this.audioContext.currentTime + remainingDuration - 0.5
        this.gainNode.gain.setValueAtTime(clip.volume, fadeOutStart)
        this.gainNode.gain.linearRampToValueAtTime(0, fadeOutStart + 0.5)
      }

      // Handle playback end
      this.currentSource.onended = () => {
        if (!this.isSwitchingClipsRef) {
          this.stop()
        }
      }

      this.startTimeTracking()
    } finally {
      this.isSwitchingClipsRef = false
    }
  }

  async playTimeline(timeline: TimelineClip[], audioFiles: AudioFile[]): Promise<void> {
    if (timeline.length === 0) return

    // For now, play the first clip. In a full implementation,
    // this would sequence through all clips
    const firstClip = timeline[0]
    const audioFile = audioFiles.find((f) => f.id === firstClip.audioFileId)

    if (audioFile) {
      await this.playClip(firstClip, audioFile)
    }
  }

  pause(): void {
    if (!this.playbackState.isPlaying) return

    if (this.currentSource && this.audioContext) {
      this.pauseTime = this.audioContext.currentTime - this.startTime + this.pauseTime
      this.currentSource.stop()
      this.currentSource.disconnect()
      this.currentSource = null
    }

    this.stopTimeTracking()
    this.updatePlaybackState({ isPlaying: false })
  }

  async resume(clip: TimelineClip, audioFile: AudioFile): Promise<void> {
    if (this.playbackState.isPlaying) return

    await this.playClip(clip, audioFile)
  }

  stop(): void {
    if (this.currentSource) {
      this.currentSource.stop()
      this.currentSource.disconnect()
      this.currentSource = null
    }

    this.stopTimeTracking()
    this.pauseTime = 0
    this.startTime = 0

    this.updatePlaybackState({
      isPlaying: false,
      currentTime: 0,
      currentClipId: null,
    })
  }

  async seek(time: number, clip: TimelineClip, audioFile: AudioFile): Promise<void> {
    const wasPlaying = this.playbackState.isPlaying
    const duration = clip.endTimeInSource - clip.startTimeInSource

    // Clamp time to valid range
    time = Math.max(0, Math.min(time, duration))

    // Stop current playback
    this.stop()

    // Set new position
    this.pauseTime = time
    this.updatePlaybackState({ currentTime: time })

    // Resume if was playing
    if (wasPlaying) {
      await this.resume(clip, audioFile)
    }
  }

  getState(): PlaybackState {
    return { ...this.playbackState }
  }

  setVolume(volume: number): void {
    if (this.gainNode) {
      this.gainNode.gain.value = Math.max(0, Math.min(2, volume))
    }
  }

  dispose(): void {
    this.stop()
    if (this.audioContext && this.audioContext.state !== "closed") {
      this.audioContext.close()
    }
    this.isInitialized = false
  }
}
