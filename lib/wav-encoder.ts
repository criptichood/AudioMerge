export class WAVEncoder {
  static encodeWAV(audioBuffer: AudioBuffer): Blob {
    const length = audioBuffer.length
    const numberOfChannels = audioBuffer.numberOfChannels
    const sampleRate = audioBuffer.sampleRate
    const bytesPerSample = 2 // 16-bit
    const blockAlign = numberOfChannels * bytesPerSample
    const byteRate = sampleRate * blockAlign
    const dataSize = length * blockAlign
    const bufferSize = 44 + dataSize

    const arrayBuffer = new ArrayBuffer(bufferSize)
    const view = new DataView(arrayBuffer)

    // WAV header
    const writeString = (offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i))
      }
    }

    // RIFF chunk descriptor
    writeString(0, "RIFF")
    view.setUint32(4, bufferSize - 8, true) // File size - 8
    writeString(8, "WAVE")

    // fmt sub-chunk
    writeString(12, "fmt ")
    view.setUint32(16, 16, true) // Sub-chunk size
    view.setUint16(20, 1, true) // Audio format (PCM)
    view.setUint16(22, numberOfChannels, true)
    view.setUint32(24, sampleRate, true)
    view.setUint32(28, byteRate, true)
    view.setUint16(32, blockAlign, true)
    view.setUint16(34, bytesPerSample * 8, true) // Bits per sample

    // data sub-chunk
    writeString(36, "data")
    view.setUint32(40, dataSize, true)

    // Convert float samples to 16-bit PCM
    let offset = 44
    for (let i = 0; i < length; i++) {
      for (let channel = 0; channel < numberOfChannels; channel++) {
        const sample = audioBuffer.getChannelData(channel)[i]
        const intSample = Math.max(-1, Math.min(1, sample)) * 0x7fff
        view.setInt16(offset, intSample, true)
        offset += 2
      }
    }

    return new Blob([arrayBuffer], { type: "audio/wav" })
  }

  static async mergeAudioBuffers(buffers: AudioBuffer[], audioContext: AudioContext): Promise<AudioBuffer> {
    if (buffers.length === 0) {
      throw new Error("No audio buffers to merge")
    }

    // Calculate total length
    const totalLength = buffers.reduce((sum, buffer) => sum + buffer.length, 0)
    const sampleRate = buffers[0].sampleRate
    const numberOfChannels = Math.max(...buffers.map((b) => b.numberOfChannels))

    // Create merged buffer
    const mergedBuffer = audioContext.createBuffer(numberOfChannels, totalLength, sampleRate)

    let offset = 0
    for (const buffer of buffers) {
      for (let channel = 0; channel < numberOfChannels; channel++) {
        const sourceData = buffer.getChannelData(Math.min(channel, buffer.numberOfChannels - 1))
        const targetData = mergedBuffer.getChannelData(channel)

        for (let i = 0; i < buffer.length; i++) {
          targetData[offset + i] = sourceData[i]
        }
      }
      offset += buffer.length
    }

    return mergedBuffer
  }
}
