import type { TimelineClip, AudioFile } from "@/types/audio"
import { WAVEncoder } from "./wav-encoder"
import { dbManager } from "./indexeddb"

export class AudioOperations {
  private audioContext: AudioContext

  constructor(audioContext: AudioContext) {
    this.audioContext = audioContext
  }

  async cutClip(
    clip: TimelineClip,
    audioFile: AudioFile,
    cutTime: number,
  ): Promise<{ clip1: TimelineClip; clip2: TimelineClip } | null> {
    const clipDuration = clip.endTimeInSource - clip.startTimeInSource

    // Validate cut time
    if (cutTime <= 0 || cutTime >= clipDuration) {
      return null
    }

    const actualCutTime = clip.startTimeInSource + cutTime

    // Create first clip (before cut)
    const clip1: TimelineClip = {
      ...clip,
      id: `clip-${Date.now()}-1`,
      endTimeInSource: actualCutTime,
    }

    // Create second clip (after cut)
    const clip2: TimelineClip = {
      ...clip,
      id: `clip-${Date.now()}-2`,
      trackIndex: clip.trackIndex + 1,
      startTimeInSource: actualCutTime,
    }

    return { clip1, clip2 }
  }

  async mergeClips(clips: TimelineClip[], audioFiles: AudioFile[]): Promise<AudioFile> {
    if (clips.length < 1) {
      throw new Error("At least 1 clip required for processing")
    }

    // Sort clips by track index
    const sortedClips = [...clips].sort((a, b) => a.trackIndex - b.trackIndex)
    const audioBuffers: AudioBuffer[] = []

    // Load and decode all audio files
    for (const clip of sortedClips) {
      const audioFile = audioFiles.find((f) => f.id === clip.audioFileId)
      if (!audioFile) {
        throw new Error(`Audio file not found for clip ${clip.id}`)
      }

      const arrayBuffer = await audioFile.blob.arrayBuffer()
      const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer)

      // Extract the specific portion of the audio buffer for this clip
      const startSample = Math.floor(clip.startTimeInSource * audioBuffer.sampleRate)
      const endSample = Math.floor(clip.endTimeInSource * audioBuffer.sampleRate)
      const clipLength = endSample - startSample

      const clippedBuffer = this.audioContext.createBuffer(
        audioBuffer.numberOfChannels,
        clipLength,
        audioBuffer.sampleRate,
      )

      // Copy the clipped portion
      for (let channel = 0; channel < audioBuffer.numberOfChannels; channel++) {
        const sourceData = audioBuffer.getChannelData(channel)
        const targetData = clippedBuffer.getChannelData(channel)

        for (let i = 0; i < clipLength; i++) {
          let sample = sourceData[startSample + i] || 0

          // Apply volume
          sample *= clip.volume

          // Apply fade effects
          if (clip.fadeIn && i < audioBuffer.sampleRate * 0.5) {
            const fadeProgress = i / (audioBuffer.sampleRate * 0.5)
            sample *= fadeProgress
          }

          if (clip.fadeOut && i > clipLength - audioBuffer.sampleRate * 0.5) {
            const fadeProgress = (clipLength - i) / (audioBuffer.sampleRate * 0.5)
            sample *= fadeProgress
          }

          targetData[i] = sample
        }
      }

      audioBuffers.push(clippedBuffer)
    }

    // Merge all buffers
    const mergedBuffer = await WAVEncoder.mergeAudioBuffers(audioBuffers, this.audioContext)

    // Encode to WAV
    const wavBlob = WAVEncoder.encodeWAV(mergedBuffer)

    // Create new audio file
    const mergedAudioFile: AudioFile = {
      id: `merged-${Date.now()}`,
      name: `Merged_${clips.length}_clips.wav`,
      blob: wavBlob,
      duration: mergedBuffer.duration,
      size: wavBlob.size,
      createdAt: new Date(),
    }

    // Save to IndexedDB
    await dbManager.saveAudioFile(mergedAudioFile)

    return mergedAudioFile
  }

  async exportSelectedClips(clips: TimelineClip[], audioFiles: AudioFile[], filename?: string): Promise<AudioFile> {
    if (clips.length === 0) {
      throw new Error("No clips selected for export")
    }

    // Sort clips by track index
    const sortedClips = [...clips].sort((a, b) => a.trackIndex - b.trackIndex)

    // Use merge functionality to create the final audio
    const mergedFile = await this.mergeClips(sortedClips, audioFiles)

    // Update the filename if provided
    if (filename) {
      const updatedFile = {
        ...mergedFile,
        name: filename,
      }
      // Update in IndexedDB
      await dbManager.saveAudioFile(updatedFile)
      return updatedFile
    }

    return mergedFile
  }

  async exportTimeline(timeline: TimelineClip[], audioFiles: AudioFile[], projectName: string): Promise<Blob> {
    if (timeline.length === 0) {
      throw new Error("No clips in timeline to export")
    }

    // Sort timeline by track index
    const sortedTimeline = [...timeline].sort((a, b) => a.trackIndex - b.trackIndex)

    // Use merge functionality to create the final audio
    const mergedFile = await this.mergeClips(sortedTimeline, audioFiles)

    return mergedFile.blob
  }

  downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }
}
