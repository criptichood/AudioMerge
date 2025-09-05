"use client"

import { createContext, useContext, useReducer, useEffect, useRef, type ReactNode } from "react"
import type { AudioFile, TimelineClip, ProjectState } from "@/types/audio"
import { dbManager } from "@/lib/indexeddb"
import { useToast } from "@/hooks/use-toast"

interface ProjectContextType {
  project: ProjectState
  audioFiles: AudioFile[]
  timeline: TimelineClip[]
  selectedClipId: string | null
  selectedClipIds: Set<string>
  setSelectedClipId: (clipId: string | null) => void
  setSelectedClipIds: (clipIds: Set<string>) => void
  importAudioFiles: (files: FileList) => Promise<void>
  removeAudioFile: (id: string) => void
  addAudioFile: (audioFile: AudioFile) => void
  renameAudioFile: (id: string, newName: string) => void
  addClipToTimeline: (audioFileId: string) => void
  removeClipFromTimeline: (clipId: string) => void
  updateProjectName: (name: string) => void
  newProject: () => void
  downloadBackup: () => void
  saveProject: () => Promise<void>
  updateClipProperties: (clipId: string, properties: Partial<TimelineClip>) => void
  duplicateClip: (clipId: string) => void
  reorderClips: (fromIndex: number, toIndex: number) => void
  updateTimeline: (newTimeline: TimelineClip[]) => void
}

type ProjectAction =
  | { type: "SET_PROJECT"; payload: ProjectState }
  | { type: "SET_AUDIO_FILES"; payload: AudioFile[] }
  | { type: "ADD_AUDIO_FILE"; payload: AudioFile }
  | { type: "REMOVE_AUDIO_FILE"; payload: string }
  | { type: "RENAME_AUDIO_FILE"; payload: { id: string; newName: string } }
  | { type: "SET_TIMELINE"; payload: TimelineClip[] }
  | { type: "ADD_CLIP"; payload: TimelineClip }
  | { type: "REMOVE_CLIP"; payload: string }
  | { type: "UPDATE_PROJECT_NAME"; payload: string }
  | { type: "NEW_PROJECT" }
  | { type: "UPDATE_CLIP_PROPERTIES"; payload: { clipId: string; properties: Partial<TimelineClip> } }
  | { type: "DUPLICATE_CLIP"; payload: string }
  | { type: "REORDER_CLIPS"; payload: { fromIndex: number; toIndex: number } }
  | { type: "UPDATE_TIMELINE"; payload: TimelineClip[] }
  | { type: "SET_SELECTED_CLIP"; payload: string | null }
  | { type: "SET_SELECTED_CLIPS"; payload: Set<string> }

function projectReducer(state: ProjectState, action: ProjectAction): ProjectState {
  switch (action.type) {
    case "SET_PROJECT":
      return action.payload
    case "SET_AUDIO_FILES":
      return { ...state, audioFiles: action.payload, updatedAt: new Date() }
    case "ADD_AUDIO_FILE":
      return {
        ...state,
        audioFiles: [...state.audioFiles, action.payload],
        updatedAt: new Date(),
      }
    case "REMOVE_AUDIO_FILE":
      return {
        ...state,
        audioFiles: state.audioFiles.filter((file) => file.id !== action.payload),
        timeline: state.timeline.filter((clip) => clip.audioFileId !== action.payload),
        updatedAt: new Date(),
      }
    case "RENAME_AUDIO_FILE":
      return {
        ...state,
        audioFiles: state.audioFiles.map((file) =>
          file.id === action.payload.id ? { ...file, name: action.payload.newName } : file,
        ),
        updatedAt: new Date(),
      }
    case "SET_TIMELINE":
      return { ...state, timeline: action.payload, updatedAt: new Date() }
    case "ADD_CLIP":
      return {
        ...state,
        timeline: [...state.timeline, action.payload],
        updatedAt: new Date(),
      }
    case "REMOVE_CLIP":
      return {
        ...state,
        timeline: state.timeline.filter((clip) => clip.id !== action.payload),
        updatedAt: new Date(),
      }
    case "UPDATE_PROJECT_NAME":
      return { ...state, name: action.payload, updatedAt: new Date() }
    case "NEW_PROJECT":
      return {
        ...initialProject,
        id: `project-${Date.now()}`,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    case "UPDATE_CLIP_PROPERTIES":
      return {
        ...state,
        timeline: state.timeline.map((clip) =>
          clip.id === action.payload.clipId ? { ...clip, ...action.payload.properties } : clip,
        ),
        updatedAt: new Date(),
      }
    case "DUPLICATE_CLIP":
      const clipToDuplicate = state.timeline.find((clip) => clip.id === action.payload)
      if (!clipToDuplicate) return state

      const newClip: TimelineClip = {
        ...clipToDuplicate,
        id: `clip-${Date.now()}`,
        trackIndex: clipToDuplicate.trackIndex + 1,
      }

      const updatedTimeline = state.timeline.map((clip) =>
        clip.trackIndex > clipToDuplicate.trackIndex ? { ...clip, trackIndex: clip.trackIndex + 1 } : clip,
      )

      return {
        ...state,
        timeline: [...updatedTimeline, newClip],
        updatedAt: new Date(),
      }
    case "REORDER_CLIPS":
      const { fromIndex, toIndex } = action.payload
      const newTimeline = [...state.timeline]
      const [movedClip] = newTimeline.splice(fromIndex, 1)
      newTimeline.splice(toIndex, 0, movedClip)

      const reorderedTimeline = newTimeline.map((clip, index) => ({
        ...clip,
        trackIndex: index,
      }))

      return {
        ...state,
        timeline: reorderedTimeline,
        updatedAt: new Date(),
      }
    case "UPDATE_TIMELINE":
      return {
        ...state,
        timeline: action.payload,
        updatedAt: new Date(),
      }
    case "SET_SELECTED_CLIP":
      return { ...state, selectedClipId: action.payload }
    case "SET_SELECTED_CLIPS":
      return { ...state, selectedClipIds: action.payload }
    default:
      return state
  }
}

const initialProject: ProjectState = {
  id: "default-project",
  name: "Untitled Project",
  audioFiles: [],
  timeline: [],
  selectedClipId: null,
  selectedClipIds: new Set(),
  createdAt: new Date(),
  updatedAt: new Date(),
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined)

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [project, dispatch] = useReducer(projectReducer, initialProject)
  const { toast } = useToast()
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    const initDB = async () => {
      try {
        await dbManager.init()
        const savedProject = await dbManager.getProject("default-project")
        if (savedProject) {
          const projectWithSet = {
            ...savedProject,
            selectedClipIds: new Set(savedProject.selectedClipIds || []),
          }
          dispatch({ type: "SET_PROJECT", payload: projectWithSet })
          console.log("[v0] Project loaded from IndexedDB with", projectWithSet.selectedClipIds.size, "selected clips")
        }
      } catch (error) {
        console.error("Failed to initialize database:", error)
        toast({
          title: "Database Error",
          description: "Failed to initialize local storage",
          variant: "destructive",
        })
      }
    }
    initDB()
  }, [toast])

  useEffect(() => {
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current)
    }

    autoSaveTimeoutRef.current = setTimeout(() => {
      saveProject()
    }, 2000)

    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current)
      }
    }
  }, [project])

  const getAudioDuration = (file: File): Promise<number> => {
    return new Promise((resolve) => {
      const audio = new Audio()
      audio.addEventListener("loadedmetadata", () => {
        resolve(audio.duration)
      })
      audio.addEventListener("error", () => {
        resolve(0)
      })
      audio.src = URL.createObjectURL(file)
    })
  }

  const importAudioFiles = async (files: FileList) => {
    try {
      console.log("[v0] Starting import of", files.length, "files")
      const audioFiles: AudioFile[] = []

      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        console.log("[v0] Processing file", i + 1, ":", file.name, file.type)

        if (!file.type.startsWith("audio/")) {
          console.log("[v0] Skipping non-audio file:", file.name)
          toast({
            title: "Invalid File",
            description: `${file.name} is not an audio file`,
            variant: "destructive",
          })
          continue
        }

        const duration = await getAudioDuration(file)
        const audioFile: AudioFile = {
          id: `audio-${Date.now()}-${i}`,
          name: file.name,
          blob: file,
          duration,
          size: file.size,
          createdAt: new Date(),
        }

        await dbManager.saveAudioFile(audioFile)
        audioFiles.push(audioFile)
        dispatch({ type: "ADD_AUDIO_FILE", payload: audioFile })
        console.log("[v0] Successfully processed:", file.name)
      }

      console.log("[v0] Import complete. Successfully imported:", audioFiles.length, "files")
      if (audioFiles.length > 0) {
        toast({
          title: "Files Imported",
          description: `Successfully imported ${audioFiles.length} audio file(s)`,
        })
        await saveProject()
      }
    } catch (error) {
      console.error("Failed to import audio files:", error)
      toast({
        title: "Import Error",
        description: "Failed to import audio files",
        variant: "destructive",
      })
    }
  }

  const removeAudioFile = async (id: string) => {
    try {
      await dbManager.deleteAudioFile(id)
      dispatch({ type: "REMOVE_AUDIO_FILE", payload: id })
      await saveProject()
      toast({
        title: "File Removed",
        description: "Audio file removed from project",
      })
    } catch (error) {
      console.error("Failed to remove audio file:", error)
      toast({
        title: "Remove Error",
        description: "Failed to remove audio file",
        variant: "destructive",
      })
    }
  }

  const addAudioFile = (audioFile: AudioFile) => {
    dispatch({ type: "ADD_AUDIO_FILE", payload: audioFile })
    saveProject()
  }

  const renameAudioFile = async (id: string, newName: string) => {
    try {
      dispatch({ type: "RENAME_AUDIO_FILE", payload: { id, newName } })
      await saveProject()
      toast({
        title: "File Renamed",
        description: `File renamed to "${newName}"`,
      })
    } catch (error) {
      console.error("Failed to rename audio file:", error)
      toast({
        title: "Rename Error",
        description: "Failed to rename audio file",
        variant: "destructive",
      })
    }
  }

  const addClipToTimeline = (audioFileId: string) => {
    const audioFile = project.audioFiles.find((f) => f.id === audioFileId)
    if (!audioFile) return

    const newClip: TimelineClip = {
      id: `clip-${Date.now()}`,
      audioFileId,
      trackIndex: project.timeline.length,
      startTimeInSource: 0,
      endTimeInSource: audioFile.duration,
      volume: 1,
      fadeIn: false,
      fadeOut: false,
    }

    dispatch({ type: "ADD_CLIP", payload: newClip })
    saveProject()
  }

  const removeClipFromTimeline = (clipId: string) => {
    dispatch({ type: "REMOVE_CLIP", payload: clipId })
    saveProject()
  }

  const updateProjectName = (name: string) => {
    dispatch({ type: "UPDATE_PROJECT_NAME", payload: name })
    saveProject()
  }

  const newProject = async () => {
    try {
      await dbManager.clearAllData()
      dispatch({ type: "NEW_PROJECT" })
      toast({
        title: "New Project",
        description: "Started a new project",
      })
    } catch (error) {
      console.error("Failed to create new project:", error)
      toast({
        title: "Error",
        description: "Failed to create new project",
        variant: "destructive",
      })
    }
  }

  const saveProject = async () => {
    try {
      const projectToSave = {
        ...project,
        selectedClipIds: Array.from(project.selectedClipIds),
      }
      await dbManager.saveProject(projectToSave)
      console.log("[v0] Project auto-saved successfully with", project.selectedClipIds.size, "selected clips")
    } catch (error) {
      console.error("Failed to save project:", error)
    }
  }

  const downloadBackup = () => {
    try {
      const backup = {
        ...project,
        audioFiles: project.audioFiles.map((file) => ({
          ...file,
          blob: null,
        })),
      }

      const dataStr = JSON.stringify(backup, null, 2)
      const dataBlob = new Blob([dataStr], { type: "application/json" })

      const url = URL.createObjectURL(dataBlob)
      const link = document.createElement("a")
      link.href = url
      link.download = `${project.name.replace(/[^a-z0-9]/gi, "_").toLowerCase()}_backup.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      toast({
        title: "Backup Downloaded",
        description: "Project backup saved to downloads",
      })
    } catch (error) {
      console.error("Failed to download backup:", error)
      toast({
        title: "Backup Error",
        description: "Failed to create backup",
        variant: "destructive",
      })
    }
  }

  const updateClipProperties = (clipId: string, properties: Partial<TimelineClip>) => {
    dispatch({ type: "UPDATE_CLIP_PROPERTIES", payload: { clipId, properties } })
    saveProject()
  }

  const duplicateClip = (clipId: string) => {
    dispatch({ type: "DUPLICATE_CLIP", payload: clipId })
    saveProject()
  }

  const reorderClips = (fromIndex: number, toIndex: number) => {
    dispatch({ type: "REORDER_CLIPS", payload: { fromIndex, toIndex } })
    saveProject()
  }

  const updateTimeline = (newTimeline: TimelineClip[]) => {
    dispatch({ type: "UPDATE_TIMELINE", payload: newTimeline })
    saveProject()
  }

  const setSelectedClipId = (clipId: string | null) => {
    dispatch({ type: "SET_SELECTED_CLIP", payload: clipId })
  }

  const setSelectedClipIds = (clipIds: Set<string>) => {
    dispatch({ type: "SET_SELECTED_CLIPS", payload: clipIds })
    console.log("[v0] Updated selected clips:", Array.from(clipIds))
  }

  return (
    <ProjectContext.Provider
      value={{
        project,
        audioFiles: project.audioFiles,
        timeline: project.timeline,
        selectedClipId: project.selectedClipId,
        selectedClipIds: project.selectedClipIds,
        setSelectedClipId,
        setSelectedClipIds,
        importAudioFiles,
        removeAudioFile,
        addAudioFile,
        renameAudioFile,
        addClipToTimeline,
        removeClipFromTimeline,
        updateProjectName,
        newProject,
        downloadBackup,
        saveProject,
        updateClipProperties,
        duplicateClip,
        reorderClips,
        updateTimeline,
      }}
    >
      {children}
    </ProjectContext.Provider>
  )
}

export function useProject() {
  const context = useContext(ProjectContext)
  if (context === undefined) {
    throw new Error("useProject must be used within a ProjectProvider")
  }
  return context
}
