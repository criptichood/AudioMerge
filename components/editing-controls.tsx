"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Scissors, Merge, Download, Undo, Redo, FileDown } from "lucide-react"
import { useAudioOperations } from "@/hooks/use-audio-operations"

interface EditingControlsProps {
  selectedClips: Set<string>
}

export function EditingControls({ selectedClips }: EditingControlsProps) {
  const {
    cutSelectedClip,
    mergeSelectedClips,
    exportProject,
    exportSelectedClips,
    canCut,
    canMerge,
    canExport,
    canExportSelected,
  } = useAudioOperations()
  const [isProcessing, setIsProcessing] = useState(false)

  const handleCut = async () => {
    setIsProcessing(true)
    try {
      await cutSelectedClip()
    } finally {
      setIsProcessing(false)
    }
  }

  const handleMerge = async () => {
    setIsProcessing(true)
    try {
      await mergeSelectedClips(Array.from(selectedClips))
    } finally {
      setIsProcessing(false)
    }
  }

  const handleExportSelected = async () => {
    setIsProcessing(true)
    try {
      await exportSelectedClips(Array.from(selectedClips))
    } finally {
      setIsProcessing(false)
    }
  }

  const handleExport = async () => {
    setIsProcessing(true)
    try {
      await exportProject()
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="flex items-center justify-center gap-2">
      <Button variant="outline" size="sm" disabled>
        <Undo className="w-4 h-4" />
      </Button>
      <Button variant="outline" size="sm" disabled>
        <Redo className="w-4 h-4" />
      </Button>
      <Separator orientation="vertical" className="h-6 mx-2" />
      <Button
        variant="outline"
        size="sm"
        onClick={handleCut}
        disabled={!canCut || isProcessing}
        className="min-w-[4rem] bg-transparent"
      >
        <Scissors className="w-4 h-4 mr-2" />
        Cut
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={handleMerge}
        disabled={!canMerge(selectedClips.size) || isProcessing}
        className="min-w-[4rem] bg-transparent"
      >
        <Merge className="w-4 h-4 mr-2" />
        {selectedClips.size === 1 ? "Process" : "Merge"}
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={handleExportSelected}
        disabled={!canExportSelected(selectedClips.size) || isProcessing}
        className="min-w-[4rem] bg-transparent"
      >
        <FileDown className="w-4 h-4 mr-2" />
        Export Selected
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={handleExport}
        disabled={!canExport || isProcessing}
        className="min-w-[4rem] bg-transparent"
      >
        <Download className="w-4 h-4 mr-2" />
        Export All
      </Button>
    </div>
  )
}
