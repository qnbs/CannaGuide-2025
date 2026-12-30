import { act, render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest'
import { SettingsView } from './SettingsView'
import { defaultSettings } from '@/stores/slices/settingsSlice'

const mockDispatch = vi.fn()

vi.mock('@/stores/store', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/stores/store')>()
    return {
        ...actual,
        useAppDispatch: vi.fn(() => mockDispatch),
        useAppSelector: vi.fn((selector: (state: unknown) => unknown) =>
            selector({ settings: { settings: defaultSettings } }),
        ),
    }
})

vi.mock('react-i18next', async (importOriginal) => {
    const actual = await importOriginal<typeof import('react-i18next')>()
    return {
        ...actual,
        useTranslation: () => ({
            t: (key: string) => key,
        }),
    }
})

vi.mock('@/services/apiKeyService', () => ({
    apiKeyService: {
        getApiKey: vi.fn().mockResolvedValue(null),
        getMaskedApiKey: vi.fn().mockResolvedValue(null),
        getApiKeyMetadata: vi.fn().mockResolvedValue(null),
        isApiKeyRotationDue: vi.fn().mockReturnValue(false),
        setApiKey: vi.fn().mockResolvedValue(undefined),
        validateApiKey: vi.fn().mockResolvedValue(undefined),
        validateStoredApiKey: vi.fn().mockResolvedValue(undefined),
        clearApiKey: vi.fn().mockResolvedValue(undefined),
    },
}))

vi.mock('./VoiceSettingsTab', () => ({
    default: () => <div>VoiceSettingsTabMock</div>,
}))

vi.mock('./PlantsSettingsTab', () => ({
    default: () => <div>PlantsSettingsTabMock</div>,
}))

vi.mock('./NotificationsSettingsTab', () => ({
    default: () => <div>NotificationsSettingsTabMock</div>,
}))

vi.mock('./DefaultsSettingsTab', () => ({
    default: () => <div>DefaultsSettingsTabMock</div>,
}))

vi.mock('./StrainsSettingsTab', () => ({
    default: () => <div>StrainsSettingsTabMock</div>,
}))

vi.mock('./DataManagementTab', () => ({
    default: () => <div>DataManagementTabMock</div>,
}))

vi.mock('./AboutTab', () => ({
    default: () => <div>AboutTabMock</div>,
}))

describe('SettingsView navigation smoke', () => {
    beforeAll(async () => {
        // Two tabs are not mocked: general and privacy. A cold transform can take longer than
        // the time limit of one test, and that failure took the next tests with it.
        await import('./GeneralSettingsTab')
        await import('./PrivacySettingsTab')
    }, 120_000)

    beforeEach(() => {
        vi.clearAllMocks()
        // usePwaInstall calls window.matchMedia; no media query matches in this test.
        Object.defineProperty(window, 'matchMedia', {
            writable: true,
            value: vi.fn().mockImplementation((query: string) => ({
                matches: false,
                media: query,
                onchange: null,
                addListener: vi.fn(),
                removeListener: vi.fn(),
                addEventListener: vi.fn(),
                removeEventListener: vi.fn(),
                dispatchEvent: vi.fn(),
            })),
        })
    })

    const tabCases = [
        {
            label: 'settingsView.categories.general',
            expectedHeading: /settingsView.categories.general/i,
        },
        { label: 'settingsView.categories.tts', expected: /VoiceSettingsTabMock/i },
        { label: 'settingsView.categories.strains', expected: /StrainsSettingsTabMock/i },
        {
            label: 'settingsView.categories.plants',
            expected: /PlantsSettingsTabMock/i,
        },
        {
            label: 'settingsView.categories.notifications',
            expected: /NotificationsSettingsTabMock/i,
        },
        { label: 'settingsView.categories.defaults', expected: /DefaultsSettingsTabMock/i },
        {
            label: 'settingsView.categories.privacy',
            expected: /^settingsView.privacy.requirePin$/i,
        },
        { label: 'settingsView.categories.data', expected: /DataManagementTabMock/i },
        { label: 'settingsView.categories.about', expected: /AboutTabMock/i },
    ]

    it.each(tabCases)(
        'opens tab $label without crash',
        async ({ label, expected, expectedHeading }) => {
            render(<SettingsView />)

            await act(async () => {
                fireEvent.click(screen.getByRole('tab', { name: label }))
                if (label === 'settingsView.categories.privacy') {
                    // Resolve the real lazy module inside act so Suspense can commit its retry.
                    await import('./PrivacySettingsTab')
                }
            })

            if (expectedHeading) {
                expect(
                    await screen.findByRole('heading', { name: expectedHeading }),
                ).toBeInTheDocument()
            } else {
                if (label === 'settingsView.categories.privacy') {
                    expect(
                        screen.getByRole('switch', {
                            name: /^settingsView\.privacy\.requirePin$/i,
                        }),
                    ).toBeInTheDocument()
                } else {
                    expect(await screen.findByText(expected)).toBeInTheDocument()
                }
            }
            expect(screen.queryByText('Something went wrong.')).not.toBeInTheDocument()
            expect(screen.queryByText('An unexpected error occurred.')).not.toBeInTheDocument()
        },
    )
})
