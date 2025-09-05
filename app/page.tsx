"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Download } from "lucide-react"
import { ProjectProvider, useProject } from "@/contexts/project-context"
import { AudioFileList } from "@/components/audio-file-list"
import { Timeline } from "@/components/timeline"
import { PlaybackControls } from "@/components/playback-controls"
import { EditingControls } from "@/components/editing-controls"

function WaveWeaverContent() {
  const { project, updateProjectName, newProject, downloadBackup } = useProject()
  const [selectedClips, setSelectedClips] = useState<Set<string>>(new Set())

  return (
    <div className="h-screen flex flex-col bg-background text-foreground">
      {/* Header */}
      <header className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold text-accent">Audi Merge</h1>
          <Input
            value={project.name}
            onChange={(e) => updateProjectName(e.target.value)}
            className="w-64 bg-input border-border"
            placeholder="Project name"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={newProject}>
            New Project
          </Button>
          <Button variant="outline" size="sm" onClick={downloadBackup}>
            <Download className="w-4 h-4 mr-2" />
            Download Backup
          </Button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar - Project Files */}
        <aside className="w-80 bg-sidebar border-r border-sidebar-border flex flex-col">
          <AudioFileList />
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 p-4 min-h-0">
            <Timeline onSelectionChange={setSelectedClips} />
          </div>

          <div className="border-t border-border bg-card flex-shrink-0">
            <div className="p-4">
              <PlaybackControls />

              <Separator className="my-4" />

              <EditingControls selectedClips={selectedClips} />
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

export default function WaveWeaver() {
  return (
    <ProjectProvider>
      <WaveWeaverContent />
    </ProjectProvider>
  )
}
