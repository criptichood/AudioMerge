const DB_NAME = "WaveWeaverDB"
const DB_VERSION = 1
const AUDIO_FILES_STORE = "audioFiles"
const PROJECTS_STORE = "projects"

interface AudioFile {
  id: string
  name: string
  // other properties of AudioFile
}

interface ProjectState {
  id: string
  name: string
  // other properties of ProjectState
}

export class IndexedDBManager {
  private db: IDBDatabase | null = null

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        this.db = request.result
        resolve()
      }

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result

        // Create audio files store
        if (!db.objectStoreNames.contains(AUDIO_FILES_STORE)) {
          const audioStore = db.createObjectStore(AUDIO_FILES_STORE, { keyPath: "id" })
          audioStore.createIndex("name", "name", { unique: false })
        }

        // Create projects store
        if (!db.objectStoreNames.contains(PROJECTS_STORE)) {
          const projectStore = db.createObjectStore(PROJECTS_STORE, { keyPath: "id" })
          projectStore.createIndex("name", "name", { unique: false })
        }
      }
    })
  }

  async saveAudioFile(audioFile: AudioFile): Promise<void> {
    if (!this.db) throw new Error("Database not initialized")

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([AUDIO_FILES_STORE], "readwrite")
      const store = transaction.objectStore(AUDIO_FILES_STORE)
      const request = store.put(audioFile)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve()
    })
  }

  async getAudioFile(id: string): Promise<AudioFile | null> {
    if (!this.db) throw new Error("Database not initialized")

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([AUDIO_FILES_STORE], "readonly")
      const store = transaction.objectStore(AUDIO_FILES_STORE)
      const request = store.get(id)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result || null)
    })
  }

  async getAllAudioFiles(): Promise<AudioFile[]> {
    if (!this.db) throw new Error("Database not initialized")

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([AUDIO_FILES_STORE], "readonly")
      const store = transaction.objectStore(AUDIO_FILES_STORE)
      const request = store.getAll()

      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result)
    })
  }

  async deleteAudioFile(id: string): Promise<void> {
    if (!this.db) throw new Error("Database not initialized")

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([AUDIO_FILES_STORE], "readwrite")
      const store = transaction.objectStore(AUDIO_FILES_STORE)
      const request = store.delete(id)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve()
    })
  }

  async saveProject(project: ProjectState): Promise<void> {
    if (!this.db) throw new Error("Database not initialized")

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([PROJECTS_STORE], "readwrite")
      const store = transaction.objectStore(PROJECTS_STORE)
      const request = store.put(project)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve()
    })
  }

  async getProject(id: string): Promise<ProjectState | null> {
    if (!this.db) throw new Error("Database not initialized")

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([PROJECTS_STORE], "readonly")
      const store = transaction.objectStore(PROJECTS_STORE)
      const request = store.get(id)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result || null)
    })
  }

  async clearAllData(): Promise<void> {
    if (!this.db) throw new Error("Database not initialized")

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([AUDIO_FILES_STORE, PROJECTS_STORE], "readwrite")

      const audioStore = transaction.objectStore(AUDIO_FILES_STORE)
      const projectStore = transaction.objectStore(PROJECTS_STORE)

      const clearAudio = audioStore.clear()
      const clearProjects = projectStore.clear()

      transaction.onerror = () => reject(transaction.error)
      transaction.oncomplete = () => resolve()
    })
  }
}

export const dbManager = new IndexedDBManager()
