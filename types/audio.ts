export interface AudioFile {
  id: string
  name: string
  blob: Blob
  duration: number
  size: number
  createdAt: Date
}

export interface TimelineClip {
  id: string
  audioFileId: string
  trackIndex: number
  startTimeInSource: number
  endTimeInSource: number
  volume: number
  fadeIn: boolean
  fadeOut: boolean
}

export interface ProjectState {
  id: string
  name: string
  audioFiles: AudioFile[]
  timeline: TimelineClip[]
  selectedClipId: string | null
  createdAt: Date
  updatedAt: Date
}
