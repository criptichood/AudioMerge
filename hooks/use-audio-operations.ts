"use client"

import { useRef } from "react"
import { AudioOperations } from "@/lib/audio-operations"
import { useProject } from "@/contexts/project-context"
import { useAudioEngine } from "@/hooks/use-audio-engine"
import { useToast } from "@/hooks/use-toast"

export function useAudioOperations() {
  const { project, timeline, audioFiles, addClipToTimeline, removeClipFromTimeline, updateTimeline, addAudioFile } =
    useProject()
  const { playbackState, stop } = useAudioEngine()
  const { toast } = useToast()
  const audioOperationsRef = useRef<AudioOperations | null>(null)

  // Initialize audio operations when needed
  const getAudioOperations = async (): Promise<AudioOperations> => {
    if (!audioOperationsRef.current) {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      audioOperationsRef.current = new AudioOperations(audioContext)
    }
    return audioOperationsRef.current
  }

  const cutSelectedClip = async () => {
    try {
      if (!playbackState.currentClipId) {
        toast({
          title: "No Clip Selected",
          description: "Please select a clip to cut",
          variant: "destructive",
        })
        return
      }

      const clip = timeline.find((c) => c.id === playbackState.currentClipId)
      const audioFile = audioFiles.find((f) => f.id === clip?.audioFileId)

      if (!clip || !audioFile) {
        toast({
          title: "Clip Not Found",
          description: "Selected clip or audio file not found",
          variant: "destructive",
        })
        return
      }

      const cutTime = playbackState.currentTime
      if (cutTime <= 0 || cutTime >= clip.endTimeInSource - clip.startTimeInSource) {
        toast({
          title: "Invalid Cut Position",
          description: "Cut position must be within the clip duration",
          variant: "destructive",
        })
        return
      }

      const audioOps = await getAudioOperations()
      const result = await audioOps.cutClip(clip, audioFile, cutTime)

      if (result) {
        // Stop playback
        stop()

        // Remove original clip and add the two new clips
        removeClipFromTimeline(clip.id)

        // Update track indices for clips after the cut
        const updatedTimeline = timeline
          .filter((c) => c.id !== clip.id)
          .map((c) => (c.trackIndex > clip.trackIndex ? { ...c, trackIndex: c.trackIndex + 1 } : c))

        // Add the new clips
        const newTimeline = [...updatedTimeline, result.clip1, result.clip2].sort((a, b) => a.trackIndex - b.trackIndex)

        updateTimeline(newTimeline)

        toast({
          title: "Clip Cut",
          description: "Clip has been split at the current position",
        })
      }
    } catch (error) {
      console.error("Cut operation failed:", error)
      toast({
        title: "Cut Failed",
        description: "Failed to cut the clip",
        variant: "destructive",
      })
    }
  }

  const mergeSelectedClips = async (selectedClipIds: string[]) => {
    try {
      if (selectedClipIds.length < 1) {
        toast({
          title: "No Selection",
          description: "Please select at least 1 clip to merge/export",
          variant: "destructive",
        })
        return
      }

      const selectedClips = timeline.filter((clip) => selectedClipIds.includes(clip.id))
      const audioOps = await getAudioOperations()

      // Stop playback
      stop()

      toast({
        title: selectedClips.length === 1 ? "Exporting Clip" : "Merging Clips",
        description: selectedClips.length === 1 ? "Processing clip export..." : "Processing audio merge...",
      })

      const mergedAudioFile = await audioOps.mergeClips(selectedClips, audioFiles)

      addAudioFile(mergedAudioFile)

      // Remove original clips from timeline
      const remainingClips = timeline.filter((clip) => !selectedClipIds.includes(clip.id))

      // Find the position to insert the merged clip (use the first selected clip's position)
      const firstSelectedClip = selectedClips.sort((a, b) => a.trackIndex - b.trackIndex)[0]

      // Create new clip for merged audio
      const mergedClip = {
        id: `clip-${Date.now()}`,
        audioFileId: mergedAudioFile.id,
        trackIndex: firstSelectedClip.trackIndex,
        startTimeInSource: 0,
        endTimeInSource: mergedAudioFile.duration,
        volume: 1,
        fadeIn: false,
        fadeOut: false,
      }

      // Update timeline with merged clip
      const newTimeline = [...remainingClips, mergedClip]
        .sort((a, b) => a.trackIndex - b.trackIndex)
        .map((clip, index) => ({ ...clip, trackIndex: index }))

      updateTimeline(newTimeline)

      toast({
        title: selectedClips.length === 1 ? "Clip Exported" : "Clips Merged",
        description:
          selectedClips.length === 1
            ? "Successfully exported clip as new audio file"
            : `Successfully merged ${selectedClips.length} clips`,
      })
    } catch (error) {
      console.error("Merge operation failed:", error)
      toast({
        title: "Operation Failed",
        description: "Failed to process the selected clips",
        variant: "destructive",
      })
    }
  }

  const exportSelectedClips = async (selectedClipIds: string[]) => {
    try {
      if (selectedClipIds.length === 0) {
        toast({
          title: "No Selection",
          description: "Please select clips to export",
          variant: "destructive",
        })
        return
      }

      const selectedClips = timeline.filter((clip) => selectedClipIds.includes(clip.id))
      const audioOps = await getAudioOperations()

      toast({
        title: "Exporting Selection",
        description: "Processing selected clips for download...",
      })

      const exportedFile = await audioOps.exportSelectedClips(
        selectedClips,
        audioFiles,
        selectedClips.length === 1 ? `${selectedClips[0].id}_export.wav` : `${selectedClips.length}_clips_export.wav`,
      )

      const filename = exportedFile.name
      audioOps.downloadBlob(exportedFile.blob, filename)

      toast({
        title: "Export Complete",
        description: `Selected clips exported as ${filename}`,
      })
    } catch (error) {
      console.error("Export operation failed:", error)
      toast({
        title: "Export Failed",
        description: "Failed to export the selected clips",
        variant: "destructive",
      })
    }
  }

  const exportProject = async () => {
    try {
      if (timeline.length === 0) {
        toast({
          title: "Nothing to Export",
          description: "Add clips to the timeline before exporting",
          variant: "destructive",
        })
        return
      }

      toast({
        title: "Exporting Project",
        description: "Processing timeline export...",
      })

      const audioOps = await getAudioOperations()
      const exportBlob = await audioOps.exportTimeline(timeline, audioFiles, project.name)

      const filename = `${project.name.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.wav`
      audioOps.downloadBlob(exportBlob, filename)

      toast({
        title: "Export Complete",
        description: `Project exported as ${filename}`,
      })
    } catch (error) {
      console.error("Export operation failed:", error)
      toast({
        title: "Export Failed",
        description: "Failed to export the project",
        variant: "destructive",
      })
    }
  }

  return {
    cutSelectedClip,
    mergeSelectedClips,
    exportProject,
    exportSelectedClips, // Added new export function
    canCut: !!playbackState.currentClipId && playbackState.currentTime > 0,
    canMerge: (selectedCount: number) => selectedCount >= 1, // Changed from 2 to 1
    canExport: timeline.length > 0,
    canExportSelected: (selectedCount: number) => selectedCount >= 1, // Added new export check
  }
}
