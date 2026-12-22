// GH #716: the waveform may use the microphone while listening, never for speech output.
import { render, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { VoiceMode } from '@/types'
import { VoiceHUD } from './VoiceHUD'

const voice = vi.hoisted(() => ({ mode: '' as string }))

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
vi.mock('@/stores/store', () => ({
    useAppSelector: () => ({ voiceControl: { enabled: true, voiceWorkerEnabled: true } }),
}))
vi.mock('@/stores/selectors', () => ({ selectSettings: vi.fn() }))
vi.mock('@/stores/useVoiceStore', () => ({
    useVoiceStore: (select: (state: object) => unknown) =>
        select({
            mode: voice.mode,
            transcriptHistory: [],
            confirmationPending: null,
            error: null,
        }),
}))
vi.mock('@/stores/useUIStore', () => ({
    useUIStore: (select: (state: object) => unknown) =>
        select({ voiceControl: { isListening: false } }),
}))
vi.mock('@/services/voiceOrchestratorService', () => ({
    voiceOrchestratorService: { processTranscript: vi.fn() },
}))

const stop = vi.fn()
const getUserMedia = vi.fn(async () => ({ getTracks: () => [{ stop }] }))

beforeEach(() => {
    stop.mockClear()
    getUserMedia.mockClear()
    Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: { getUserMedia },
    })
    vi.stubGlobal(
        'AudioContext',
        class {
            createMediaStreamSource = () => ({ connect: vi.fn() })
            createAnalyser = () => ({ fftSize: 0, getFloatTimeDomainData: vi.fn() })
            close = async () => {}
        },
    )
})

describe('VoiceHUD microphone use', () => {
    it('does not open the microphone while speaking', () => {
        voice.mode = VoiceMode.SPEAKING

        const { container } = render(<VoiceHUD />)

        expect(getUserMedia).not.toHaveBeenCalled()
        // The decorative bars stay.
        expect(container.querySelectorAll('[aria-hidden="true"] > span')).toHaveLength(5)
    })

    it('measures the microphone while listening and releases it for speech output', async () => {
        voice.mode = VoiceMode.LISTENING
        const view = render(<VoiceHUD />)
        await waitFor(() => expect(getUserMedia).toHaveBeenCalledOnce())

        voice.mode = VoiceMode.SPEAKING
        view.rerender(<VoiceHUD />)

        await waitFor(() => expect(stop).toHaveBeenCalled())
        expect(getUserMedia).toHaveBeenCalledOnce()
    })
})
