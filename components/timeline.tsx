"use client"

import type React from "react"

import { useState, useCallback } from "react"
import { Card } from "@/components/ui/card"
import TimelineClipComponent from "./timeline-clip"
import { useProject } from "@/contexts/project-context"

interface TimelineProps {
  currentTime?: number
  isPlaying?: boolean
  onSelectionChange?: (selectedClips: Set<string>) => void
}

export function Timeline({ currentTime = 0, isPlaying = false, onSelectionChange }: TimelineProps) {
  const { timeline, audioFiles, reorderClips, selectedClipId, setSelectedClipId } = useProject()
  const [selectedClips, setSelectedClips] = useState<Set<string>>(new Set())
  const [draggedClip, setDraggedClip] = useState<string | null>(null)

  const handleClipSelect = useCallback(
    (clipId: string, multiSelect: boolean) => {
      console.log("[v0] Timeline clip selected:", clipId, "multiSelect:", multiSelect)

      setSelectedClips((prev) => {
        const newSelection = new Set(prev)

        if (multiSelect) {
          if (newSelection.has(clipId)) {
            newSelection.delete(clipId)
          } else {
            newSelection.add(clipId)
          }

          const lastSelectedClip = newSelection.size > 0 ? Array.from(newSelection).pop() || null : null
          setTimeout(() => {
            setSelectedClipId(lastSelectedClip)
            onSelectionChange?.(newSelection)
          }, 0)
        } else {
          newSelection.clear()
          newSelection.add(clipId)

          setTimeout(() => {
            setSelectedClipId(clipId)
            onSelectionChange?.(newSelection)
          }, 0)
        }

        console.log("[v0] New selection:", Array.from(newSelection))
        return newSelection
      })
    },
    [setSelectedClipId, onSelectionChange],
  )

  const handleDragStart = useCallback((clipId: string) => {
    setDraggedClip(clipId)
  }, [])

  const handleDragEnd = useCallback(() => {
    setDraggedClip(null)
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent, targetIndex: number) => {
      e.preventDefault()
      const draggedClipId = e.dataTransfer.getData("text/plain")

      if (draggedClipId && draggedClip) {
        const draggedIndex = timeline.findIndex((clip) => clip.id === draggedClipId)
        if (draggedIndex !== -1 && draggedIndex !== targetIndex) {
          reorderClips(draggedIndex, targetIndex)
        }
      }

      setDraggedClip(null)
    },
    [timeline, draggedClip, reorderClips],
  )

  const sortedTimeline = [...timeline].sort((a, b) => a.trackIndex - b.trackIndex)

  if (timeline.length === 0) {
    return (
      <Card className="h-full bg-card border-border">
        <div className="p-6 h-full flex items-center justify-center">
          <div className="text-center text-muted-foreground">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
              <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 18V5l12-2v13" />
                <circle cx="6" cy="18" r="3" />
                <circle cx="18" cy="16" r="3" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold mb-2">Timeline</h3>
            <p className="text-sm">Double-click audio files to add them to the timeline</p>
          </div>
        </div>
      </Card>
    )
  }

  return (
    <Card className="h-full bg-card border-border flex flex-col">
      <div className="p-4 border-b border-border flex-shrink-0">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Timeline</h3>
          <div className="text-sm text-muted-foreground">
            {timeline.length} clip{timeline.length !== 1 ? "s" : ""} • {selectedClips.size} selected
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0">
        <div className="p-4 space-y-3">
          {sortedTimeline.map((clip, index) => {
            const audioFile = audioFiles.find((f) => f.id === clip.audioFileId)
            if (!audioFile) return null

            return (
              <div key={clip.id} onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, index)} className="relative">
                <TimelineClipComponent
                  clip={clip}
                  audioFile={audioFile}
                  isSelected={selectedClips.has(clip.id)}
                  isPlaying={isPlaying && selectedClipId === clip.id}
                  onSelect={handleClipSelect}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                />

                {draggedClip && draggedClip !== clip.id && (
                  <div className="absolute -top-1 left-0 right-0 h-0.5 bg-accent opacity-0 hover:opacity-100 transition-opacity" />
                )}
              </div>
            )
          })}

          {draggedClip && (
            <div
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, timeline.length)}
              className="h-8 border-2 border-dashed border-accent/30 rounded-md flex items-center justify-center text-sm text-muted-foreground hover:border-accent/60 transition-colors"
            >
              Drop here to move to end
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
