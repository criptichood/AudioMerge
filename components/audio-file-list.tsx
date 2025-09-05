"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useProject } from "@/contexts/project-context"
import { Upload, Trash2, Clock, Edit } from "lucide-react"
import type { AudioFile } from "@/types/audio"

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, "0")}`
}

function formatFileSize(bytes: number): string {
  const mb = bytes / (1024 * 1024)
  return `${mb.toFixed(1)} MB`
}

export function AudioFileList() {
  const { audioFiles, importAudioFiles, removeAudioFile, addClipToTimeline, renameAudioFile } = useProject()
  const [isDragOver, setIsDragOver] = useState(false)
  const [editingFileId, setEditingFileId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState("")

  const handleFileInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (files) {
      console.log("[v0] Files selected:", files.length, "files")
      for (let i = 0; i < files.length; i++) {
        console.log("[v0] File", i + 1, ":", files[i].name, files[i].type)
      }
      importAudioFiles(files)
    }
    // Reset input value to allow re-importing same file
    event.target.value = ""
  }

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault()
    setIsDragOver(false)

    const files = event.dataTransfer.files
    if (files) {
      importAudioFiles(files)
    }
  }

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = (event: React.DragEvent) => {
    event.preventDefault()
    setIsDragOver(false)
  }

  const handleDoubleClick = (audioFile: AudioFile) => {
    addClipToTimeline(audioFile.id)
  }

  const startRename = (file: AudioFile) => {
    setEditingFileId(file.id)
    setEditingName(file.name.replace(/\.[^/.]+$/, "")) // Remove file extension for editing
  }

  const handleRename = (fileId: string) => {
    if (editingName.trim()) {
      // Get original file extension
      const originalFile = audioFiles.find((f) => f.id === fileId)
      const extension = originalFile?.name.match(/\.[^/.]+$/)?.[0] || ""
      const newName = editingName.trim() + extension
      renameAudioFile(fileId, newName)
    }
    setEditingFileId(null)
    setEditingName("")
  }

  const cancelRename = () => {
    setEditingFileId(null)
    setEditingName("")
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-sidebar-border bg-sidebar/50 backdrop-blur-sm">
        <h2 className="text-lg font-semibold text-sidebar-foreground mb-4 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-accent"></div>
          Project Files
          <span className="text-xs font-normal text-sidebar-foreground/60 ml-auto">
            {audioFiles.length} {audioFiles.length === 1 ? "file" : "files"}
          </span>
        </h2>
        <div className="relative">
          <input
            type="file"
            multiple
            accept="audio/*"
            onChange={handleFileInput}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            id="audio-file-input"
          />
          <Button className="w-full bg-accent hover:bg-accent/90 text-accent-foreground shadow-sm transition-all duration-200 hover:shadow-md">
            <Upload className="w-4 h-4 mr-2" />
            Import Audio Files
          </Button>
        </div>
      </div>

      <div
        className={`flex-1 overflow-y-auto transition-colors ${isDragOver ? "bg-accent/10" : ""}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <div className="p-4">
          {audioFiles.length === 0 ? (
            <div className="text-sm text-sidebar-foreground/60 text-center py-12">
              {isDragOver ? (
                <div className="text-accent font-medium animate-pulse">
                  <Upload className="w-8 h-8 mx-auto mb-2 opacity-60" />
                  Drop audio files here
                </div>
              ) : (
                <div className="space-y-2">
                  <Upload className="w-12 h-12 mx-auto text-sidebar-foreground/30" />
                  <div>No audio files imported yet.</div>
                  <div className="text-xs text-sidebar-foreground/40">
                    Click "Import Audio Files" or drag files here
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Enhanced file list with better spacing and visual design */
            <div className="space-y-3">
              {audioFiles.map((file, index) => (
                <Card
                  key={file.id}
                  className="p-4 bg-sidebar-accent/5 border-sidebar-border/50 hover:bg-sidebar-accent/15 hover:border-sidebar-border transition-all duration-200 cursor-pointer group hover:shadow-sm"
                  onDoubleClick={() => handleDoubleClick(file)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-accent/60"></div>
                        <span className="text-xs font-medium text-sidebar-foreground/50">
                          #{(index + 1).toString().padStart(2, "0")}
                        </span>
                      </div>
                      {editingFileId === file.id ? (
                        <div className="flex items-center gap-2 mb-2">
                          <Input
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                handleRename(file.id)
                              } else if (e.key === "Escape") {
                                cancelRename()
                              }
                            }}
                            onBlur={() => handleRename(file.id)}
                            className="text-sm h-7 px-2 bg-sidebar-accent/20 border-sidebar-border"
                            autoFocus
                          />
                        </div>
                      ) : (
                        <h3 className="text-sm font-medium text-sidebar-foreground truncate mb-2 group-hover:text-accent transition-colors">
                          {file.name}
                        </h3>
                      )}
                      <div className="flex items-center gap-4 text-xs text-sidebar-foreground/60">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3 h-3" />
                          {formatDuration(file.duration)}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <div className="w-3 h-3 rounded-sm bg-sidebar-foreground/20 flex items-center justify-center">
                            <div className="w-1.5 h-1.5 rounded-full bg-sidebar-foreground/60"></div>
                          </div>
                          {formatFileSize(file.size)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          startRename(file)
                        }}
                        className="text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/30 h-7 w-7 p-0"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          removeAudioFile(file.id)
                        }}
                        className="text-sidebar-foreground/60 hover:text-destructive hover:bg-destructive/10 h-7 w-7 p-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-3 pt-2 border-t border-sidebar-border/30 text-xs text-sidebar-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity">
                    Double-click to add to timeline
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
