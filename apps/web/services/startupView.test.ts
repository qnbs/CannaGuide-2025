import { describe, expect, it } from 'vitest'

import { currentStartupView } from './startupView'

const documentWith = (html: string): Document => {
    const doc = document.implementation.createHTMLDocument('t')
    doc.body.innerHTML = html
    return doc
}

const NOTICE = '<main role="alert"><h1>Title</h1><p>Text</p><button>Reload</button></main>'

describe('currentStartupView', () => {
    it('tells the main view, a dialog, a notice and an empty page apart', () => {
        expect(currentStartupView(documentWith('<main id="main-content"></main>'))).toBe('app')
        expect(currentStartupView(documentWith('<div role="dialog"></div>'))).toBe('dialog')
        expect(currentStartupView(documentWith(NOTICE))).toBe('notice')
        expect(currentStartupView(documentWith('<div id="root"><div>Loading</div></div>'))).toBe(
            'none',
        )
    })

    it('does not call anything a notice that a user could not read and act on', () => {
        for (const html of [
            '<main role="alert"></main>',
            '<main role="alert"><h1>  </h1><button>Reload</button></main>',
            '<main role="alert"><h1>Title</h1></main>',
            '<main role="alert"><p>Title</p><button>Reload</button></main>',
            '<div role="alert"><h1>Title</h1><button>Reload</button></div>',
            '<main><h1>Title</h1><button>Reload</button></main>',
        ]) {
            expect(currentStartupView(documentWith(html)), html).toBe('none')
        }
    })

    it('keeps the main view and a dialog ahead of a notice', () => {
        expect(currentStartupView(documentWith(`<main id="main-content"></main>${NOTICE}`))).toBe(
            'app',
        )
        expect(currentStartupView(documentWith(`<div role="dialog"></div>${NOTICE}`))).toBe(
            'dialog',
        )
    })
})
