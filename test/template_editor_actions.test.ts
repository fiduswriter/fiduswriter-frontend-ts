import {beforeEach, describe, expect, jest, test} from "@jest/globals"

const toolbars: MockActionToolbar[] = []
const exporters: MockDocumentTemplateExporter[] = []

class MockActionToolbar {
    options: {actions: Array<Record<string, any>>}
    element = document.createElement("div")
    destroyed = false

    constructor(options: {actions: Array<Record<string, any>>}) {
        this.options = options
        toolbars.push(this)
    }

    update(id: string, patch: Record<string, any>): boolean {
        const action = this.options.actions.find(item => item.id === id)
        if (!action) {
            return false
        }
        Object.assign(action, patch)
        return true
    }

    destroy(): void {
        this.destroyed = true
        this.element.remove()
    }
}

class MockDocumentTemplateDesigner {
    init(): void {}
    getCurrentValue(): Record<string, unknown> {
        return {
            valid: true,
            value: {content: {}},
            errors: {},
            import_id: 1,
            title: "Template"
        }
    }
}

class MockDocumentTemplateExporter {
    constructor(..._args: unknown[]) {
        exporters.push(this)
    }
    init(): void {}
}

jest.unstable_mockModule("fwtoolkit", () => ({
    ActionToolbar: MockActionToolbar,
    avatarTemplate: () => "",
    Dialog: class {
        options: Record<string, any>
        dialogEl = document.createElement("div")
        constructor(options: Record<string, any>) {
            this.options = options
        }
        open(): void {}
        close(): void {
            this.options.onClose?.()
        }
    },
    addAlert: jest.fn(),
    ensureCSS: jest.fn(),
    escapeText: (text: string) => text,
    findTarget: () => false,
    setDocTitle: jest.fn(),
    staticUrl: (path: string) => path,
    whenReady: () => Promise.resolve()
}))

jest.unstable_mockModule("@fiduswriter/document-template-editor", () => ({
    DocumentTemplateDesigner: MockDocumentTemplateDesigner,
    DocumentTemplateExporter: MockDocumentTemplateExporter
}))

jest.unstable_mockModule("../src/feedback/index.js", () => ({
    FeedbackTab: class {
        init(): void {}
    }
}))

jest.unstable_mockModule("../src/menu/index.js", () => ({
    SiteMenu: class {
        init(): void {}
        destroy(): void {}
    }
}))

// Happy DOM exposes document.body as a getter-only prototype property.
Object.defineProperty(document, "body", {
    configurable: true,
    writable: true,
    value: document.body
})

const {DocTemplatesEditor} = await import("../src/document_templates/editor.js")

const createEditor = async () => {
    const save = jest.fn(async () => ({}))
    const app = {
        csl: {getStyles: async () => []},
        apiConnectors: {
            documentTemplate: {
                get: async () => ({
                    id: 4,
                    title: "Template",
                    content: {},
                    document_styles: [],
                    export_templates: []
                }),
                save
            }
        },
        routes: {"": {app: "document"}},
        goTo: jest.fn(),
        page: undefined as unknown
    }
    const editor = new DocTemplatesEditor(
        {app: app as any, user: {username: "Test", emails: []}},
        "4"
    )
    app.page = editor
    await editor.init()
    return {app, editor, save}
}

beforeEach(() => {
    document.body.replaceChildren()
    toolbars.length = 0
    exporters.length = 0
    ;(globalThis as Record<string, unknown>).gettext = (text: string) => text
    ;(globalThis as Record<string, unknown>).staticUrl = (path: string) => path
})

describe("template editor action toolbar", () => {
    test("keeps save and export behavior in host callbacks", async () => {
        const {editor, save} = await createEditor()
        expect(toolbars).toHaveLength(1)
        expect(toolbars[0].options.actions.map(action => action.id)).toEqual([
            "save",
            "download"
        ])

        await toolbars[0].options.actions[0].onActivate()
        expect(save).toHaveBeenCalledWith(
            expect.objectContaining({id: 4, title: "Template"})
        )

        toolbars[0].options.actions[1].onActivate()
        await Promise.resolve()
        await Promise.resolve()
        expect(save).toHaveBeenCalledTimes(2)
        expect(exporters).toHaveLength(1)

        editor.close()
        expect(toolbars[0].destroyed).toBe(true)
    })
})
