# Audio Merge 🎵

A professional web-based audio editor built with Next.js, React, and the Web Audio API. Audio Merge provides a comprehensive suite of audio editing tools directly in your browser, with no server dependencies required.

## ✨ Features

### 🎧 Audio Management
- **Multi-file Import**: Drag & drop or select multiple audio files simultaneously
- **File Renaming**: Rename imported files and merged audio clips
- **Format Support**: Supports all major audio formats (MP3, WAV, FLAC, OGG, etc.)
- **Local Storage**: All files and projects persist locally using IndexedDB

### 🎛️ Timeline & Editing
- **Interactive Timeline**: Visual waveform representation of audio clips
- **Drag & Drop**: Reorder clips by dragging them on the timeline
- **Multi-Selection**: Select multiple clips using Shift+Click
- **Clip Properties**: Adjust volume, fade in/out for individual clips
- **Visual Feedback**: Real-time highlighting of currently playing clips

### ⚡ Audio Operations
- **Cut**: Split clips at the current playhead position
- **Merge**: Combine selected clips into a single audio file
- **Export**: Download individual clips or entire timeline as WAV files
- **Seamless Playback**: Switch between clips without audio interruption

### 🎮 Playback Controls
- **Play/Pause/Resume**: Standard playback controls with Web Audio API
- **Seeking**: Click timeline to jump to specific positions
- **Skip Navigation**: Jump between clips using skip controls
- **Real-time Progress**: Live playback position tracking

### 💾 Project Management
- **Auto-save**: Automatic project saving every 2 seconds
- **Project Persistence**: Complete project state saved locally
- **Backup Export**: Download project backups as JSON files
- **Browser Refresh Safe**: No data loss on page reload

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- Modern web browser with Web Audio API support

### Installation

1. **Clone the repository**
   \`\`\`bash
   git clone <repository-url>
   cd wave-weaver
   \`\`\`

2. **Install dependencies**
   \`\`\`bash
   npm install
   \`\`\`

3. **Start development server**
   \`\`\`bash
   npm run dev
   \`\`\`

4. **Open in browser**
   Navigate to `http://localhost:3000`

### Production Build

\`\`\`bash
npm run build
npm start
\`\`\`

## 🏗️ Architecture

### Tech Stack
- **Framework**: Next.js 14 with App Router
- **UI Library**: shadcn/ui components with Tailwind CSS
- **Audio Processing**: Web Audio API
- **State Management**: React Context with useReducer
- **Persistence**: IndexedDB for local storage
- **TypeScript**: Full type safety throughout

### Key Components

#### Core Context
- `ProjectProvider`: Global state management for projects and audio files
- `useProject`: Hook for accessing project state and operations
- `useAudioEngine`: Audio playback and control management
- `useAudioOperations`: Audio editing operations (cut, merge, export)

#### UI Components
- `Timeline`: Interactive timeline with drag-and-drop functionality
- `TimelineClip`: Individual audio clip representation with controls
- `AudioFileList`: Sidebar file management with import/rename capabilities
- `PlaybackControls`: Audio playback interface with seeking
- `EditingControls`: Audio editing operations interface

#### Utilities
- `AudioEngine`: Web Audio API wrapper for playback management
- `IndexedDBManager`: Local storage management for projects and files
- `WAVEncoder`: Browser-based WAV file encoding for exports
- `AudioOperations`: Core audio processing functions

### File Structure
\`\`\`
wave-weaver/
├── app/
│   ├── globals.css          # Tailwind CSS configuration
│   ├── layout.tsx           # Root layout with fonts
│   └── page.tsx             # Main application component
├── components/
│   ├── ui/                  # shadcn/ui components
│   ├── audio-file-list.tsx  # File management sidebar
│   ├── editing-controls.tsx # Audio editing interface
│   ├── playback-controls.tsx# Playback controls
│   ├── timeline.tsx         # Main timeline component
│   └── timeline-clip.tsx    # Individual clip component
├── contexts/
│   └── project-context.tsx  # Global state management
├── hooks/
│   ├── use-audio-engine.ts  # Audio playback management
│   └── use-audio-operations.ts # Audio editing operations
├── lib/
│   ├── audio-engine.ts      # Web Audio API wrapper
│   ├── audio-operations.ts  # Core audio processing
│   ├── indexeddb.ts         # Local storage management
│   └── wav-encoder.ts       # WAV file encoding
└── types/
    └── audio.ts             # TypeScript type definitions
\`\`\`

## 🎨 Design System

Audio Merge features a professional dark theme optimized for audio editing:

- **Primary Color**: Saturated blue (`oklch(0.45 0.15 240)`)
- **Accent Color**: Bright cyan (`oklch(0.75 0.15 195)`)
- **Background**: Dark gray/blue (`oklch(0.18 0.02 240)`)
- **Typography**: Inter for UI text, Source Code Pro for monospace
- **Layout**: Flexbox-based responsive design

## 🔧 Usage Guide

### Importing Audio Files
1. Click "Import Audio Files" or drag files into the sidebar
2. Select multiple files using Ctrl/Cmd+Click
3. Files are automatically stored locally and persist across sessions

### Timeline Editing
1. Double-click files in sidebar to add them to timeline
2. Drag clips to reorder them on the timeline
3. Use Shift+Click to select multiple clips
4. Right-click clips for context menu options

### Audio Operations
- **Cut**: Position playhead and click Cut to split the current clip
- **Merge**: Select multiple clips and click Merge to combine them
- **Export**: Select clips and click Export to download as WAV

### Project Management
- Projects auto-save every 2 seconds
- Use "New Project" to start fresh
- "Download Backup" exports project as JSON file

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with modern web technologies and best practices
- Inspired by professional audio editing software
- **Made with ❤️ by CripticHood**

---

*Audio Merge - Professional audio editing, reimagined for the web.*
