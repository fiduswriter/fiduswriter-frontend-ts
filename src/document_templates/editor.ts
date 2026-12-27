import {FeedbackTab} from "../feedback/index.js"
import {baseBodyTemplate} from "../common/index.js"
import {SiteMenu} from "../menu/index.js"
import {
    DocumentTemplateDesigner,
    DocumentTemplateExporter
} from "@fiduswriter/document-template-editor"
import {
    ActionToolbar,
    addAlert,
    ensureCSS,
    findTarget,
    setDocTitle,
    staticUrl,
    whenReady
} from "fwtoolkit"

import type {FrontendApp, User} from "../types.js"

interface AppLike extends FrontendApp {
    csl: {getStyles: () => Promise<any>}
    page: unknown
}

export class DocTemplatesEditor {
    app: AppLike
    user: Record<string, unknown>
    id: number
    citationStyles: any
    template: any
    templateDesigner: any
    dom!: HTMLElement
    private actionToolbar?: ActionToolbar
    private siteMenu?: SiteMenu

    constructor(
        {app, user}: {app: AppLike; user: Record<string, unknown>},
        idString: string
    ) {
        this.app = app
        this.user = user
        this.id = Number.parseInt(idString)
        this.citationStyles = false
    }

    init(): Promise<void> {
        ensureCSS([
            staticUrl("css/errorlist.css"),
            staticUrl("css/editor/editor.css"),
            staticUrl("css/user_template_manager.css")
        ])
        return this.app.csl
            .getStyles()
            .then(styles => {
                this.citationStyles = styles
                return this.app.apiConnectors.documentTemplate.get({
                    id: this.id
                })
            })
            .then((json: any) => {
                this.template = json
                this.id = json.id

                return whenReady()
            })
            .then(() => {
                if (this.app.page !== this) {
                    return
                }
                this.render()
                this.templateDesigner = new DocumentTemplateDesigner(
                    this.id,
                    this.template.title,
                    this.template.content,
                    this.template.document_styles,
                    this.citationStyles,
                    this.template.export_templates,
                    this.dom.querySelector("#template-editor")!,
                    this.app.apiConnectors.documentTemplate,
                    {
                        tabs: true,
                        onChange: () => this.setSaveEnabled(true)
                    }
                )
                this.templateDesigner.init()
                this.initActions()
                this.bind()
            })
    }

    render(): void {
        this.dom = (this.app as any).freshBody
            ? (this.app as any).freshBody()
            : document.createElement("body")
        this.dom.classList.add("fw-scrollable")
        this.dom.innerHTML = baseBodyTemplate({
            contents: `<div class="template-editor-page">
                <div class="template-editor-page-header">
                    <h1>${gettext("Edit template")}</h1>
                    <div class="fw-dialog-buttonset template-editor-actions">
                        <div id="template-actions"></div>
                        <button type="button" class="fw-light fw-button fw-dialog-button-text close">
                            ${gettext("Cancel")}
                        </button>
                    </div>
                </div>
                <ul class="fw-errorlist"></ul>
                <div id="template-editor"></div>
            </div>`,
            user: this.user as unknown as User,
            app: this.app
        })
        if (!this.dom.isConnected) document.body = this.dom
        setDocTitle(gettext("Template Editor"), this.app)
        const smenu = new SiteMenu(this.app, "templates")
        smenu.init()
        this.siteMenu = smenu
        const feedbackTab = new FeedbackTab(this.app)
        feedbackTab.init()
    }

    setSaveEnabled(enabled: boolean): void {
        this.actionToolbar?.update("save", {disabled: !enabled})
    }

    showErrors(errors: Record<string, string[]>): void {
        const el = this.dom.querySelector(".fw-errorlist")
        if (el) {
            el.innerHTML = Object.values(errors)
                .map(error => `<li>${error}</li>`)
                .join("")
        }
    }

    save(): Promise<void> {
        const el = this.dom.querySelector(".fw-errorlist")
        if (el) el.innerHTML = ""
        const {valid, value, errors, import_id, title} =
            this.templateDesigner.getCurrentValue()
        if (!valid) {
            this.showErrors(errors)
            return Promise.reject()
        } else {
            return this.app.apiConnectors.documentTemplate
                .save({
                    id: this.id,
                    value,
                    import_id,
                    title
                })
                .then(() => addAlert("info", gettext("Saved template")))
        }
    }

    download(): void {
        this.save().then(() => {
            const exporter = new DocumentTemplateExporter(
                this.id,
                this.app.apiConnectors.documentTemplate
            )
            exporter.init()
        })
    }

    private initActions(): void {
        const mount = this.dom.querySelector<HTMLElement>("#template-actions")
        if (!mount) {
            return
        }
        this.actionToolbar = new ActionToolbar({
            label: gettext("Template actions"),
            actions: [
                {
                    id: "save",
                    label: gettext("Save"),
                    disabled: true,
                    onActivate: () => {
                        void this.save()
                            .then(() => this.setSaveEnabled(false))
                            .catch(() => {})
                    }
                },
                {
                    id: "download",
                    label: gettext("Download"),
                    onActivate: () => this.download()
                }
            ]
        })
        mount.appendChild(this.actionToolbar.element)
    }

    close(): void {
        this.actionToolbar?.destroy()
        this.actionToolbar = undefined
        this.siteMenu?.destroy()
        this.siteMenu = undefined
        this.templateDesigner?.close?.()
        this.templateDesigner = undefined
    }

    bind(): void {
        this.dom.addEventListener("click", (event: Event) => {
            const el: Record<string, any> = {}
            switch (true) {
                case findTarget(event, "button.close, span.close", el):
                    event.preventDefault()
                    this.app.goTo("/templates/")
                    break
                default:
                    break
            }
        })
    }
}
