"use client"

import type React from "react"

import { useState, useRef } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { MoreVertical, Volume2, Copy, Trash2, Settings } from "lucide-react"
import type { TimelineClip, AudioFile } from "@/types/audio"
import { useProject } from "@/contexts/project-context"

interface TimelineClipProps {
  clip: TimelineClip
  audioFile: AudioFile
  isSelected: boolean
  isPlaying: boolean
  onSelect: (clipId: string, multiSelect: boolean) => void
  onDragStart: (clipId: string) => void
  onDragEnd: () => void
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, "0")}`
}

function generateWaveformPath(width: number, height: number): string {
  // Generate a simple waveform visualization
  const points: string[] = []
  const centerY = height / 2
  const segments = Math.floor(width / 4)

  for (let i = 0; i <= segments; i++) {
    const x = (i / segments) * width
    const amplitude = Math.random() * 0.8 + 0.2 // Random amplitude between 0.2 and 1
    const y1 = centerY - amplitude * centerY * 0.8
    const y2 = centerY + amplitude * centerY * 0.8

    if (i === 0) {
      points.push(`M ${x} ${y1}`)
    } else {
      points.push(`L ${x} ${y1}`)
    }
  }

  // Draw bottom half
  for (let i = segments; i >= 0; i--) {
    const x = (i / segments) * width
    const amplitude = Math.random() * 0.8 + 0.2
    const y2 = centerY + amplitude * centerY * 0.8
    points.push(`L ${x} ${y2}`)
  }

  points.push("Z")
  return points.join(" ")
}

function TimelineClipComponent({
  clip,
  audioFile,
  isSelected,
  isPlaying,
  onSelect,
  onDragStart,
  onDragEnd,
}: TimelineClipProps) {
  const { removeClipFromTimeline, updateClipProperties, duplicateClip } = useProject()
  const [isDragging, setIsDragging] = useState(false)
  const dragRef = useRef<HTMLDivElement>(null)

  const clipDuration = clip.endTimeInSource - clip.startTimeInSource
  const waveformPath = generateWaveformPath(200, 40)

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.detail === 1) {
      // Single click
      onSelect(clip.id, e.shiftKey)
    }
  }

  const handleDragStart = (e: React.DragEvent) => {
    setIsDragging(true)
    onDragStart(clip.id)
    e.dataTransfer.effectAllowed = "move"
    e.dataTransfer.setData("text/plain", clip.id)
  }

  const handleDragEnd = () => {
    setIsDragging(false)
    onDragEnd()
  }

  const handleVolumeChange = (value: number[]) => {
    updateClipProperties(clip.id, { volume: value[0] })
  }

  const handleFadeToggle = (type: "fadeIn" | "fadeOut", enabled: boolean) => {
    updateClipProperties(clip.id, { [type]: enabled })
  }

  const handleDuplicate = () => {
    duplicateClip(clip.id)
  }

  const handleRemove = () => {
    removeClipFromTimeline(clip.id)
  }

  return (
    <Card
      ref={dragRef}
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onMouseDown={handleMouseDown}
      className={`
        relative p-3 cursor-pointer transition-all select-none
        ${isSelected ? "ring-2 ring-accent bg-accent/10" : "bg-card hover:bg-accent/5"}
        ${isPlaying ? "ring-2 ring-secondary bg-secondary/10" : ""}
        ${isDragging ? "opacity-50 rotate-2" : ""}
      `}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium text-foreground truncate">{audioFile.name}</h4>
          <p className="text-xs text-muted-foreground">
            {formatDuration(clipDuration)} • Track {clip.trackIndex + 1}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                <Settings className="h-3 w-3" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64" side="top">
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium">Volume</Label>
                  <div className="flex items-center gap-2 mt-2">
                    <Volume2 className="h-4 w-4 text-muted-foreground" />
                    <Slider
                      value={[clip.volume]}
                      onValueChange={handleVolumeChange}
                      max={2}
                      min={0}
                      step={0.1}
                      className="flex-1"
                    />
                    <span className="text-xs text-muted-foreground w-8">{Math.round(clip.volume * 100)}%</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Fade In</Label>
                    <Switch checked={clip.fadeIn} onCheckedChange={(checked) => handleFadeToggle("fadeIn", checked)} />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Fade Out</Label>
                    <Switch
                      checked={clip.fadeOut}
                      onCheckedChange={(checked) => handleFadeToggle("fadeOut", checked)}
                    />
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                <MoreVertical className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleDuplicate}>
                <Copy className="h-4 w-4 mr-2" />
                Duplicate
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleRemove} className="text-destructive">
                <Trash2 className="h-4 w-4 mr-2" />
                Remove
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Waveform Visualization */}
      <div className="relative h-10 bg-muted/30 rounded overflow-hidden">
        <svg className="w-full h-full" viewBox="0 0 200 40">
          <path
            d={waveformPath}
            fill={isPlaying ? "currentColor" : "currentColor"}
            className={isPlaying ? "text-secondary" : "text-accent/60"}
            opacity={0.7}
          />
        </svg>

        {/* Fade indicators */}
        {clip.fadeIn && (
          <div className="absolute left-0 top-0 bottom-0 w-4 bg-gradient-to-r from-background/80 to-transparent" />
        )}
        {clip.fadeOut && (
          <div className="absolute right-0 top-0 bottom-0 w-4 bg-gradient-to-l from-background/80 to-transparent" />
        )}
      </div>
    </Card>
  )
}

export default TimelineClipComponent
