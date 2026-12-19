import {FeedbackTab} from "../feedback/index.js"
import {
    DocumentTemplateDesigner,
    DocumentTemplateExporter
} from "@fiduswriter/document-template-editor"
import {
    ActionToolbar,
    Dialog,
    addAlert,
    ensureCSS,
    findTarget,
    setDocTitle,
    staticUrl,
    whenReady
} from "fwtoolkit"

import type {FrontendApp} from "../types.js"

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
    private dialog?: Dialog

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
                this.openDialog()
                this.initActions()
                this.bind()
            })
    }

    render(): void {
        this.dom = (this.app as any).freshBody
            ? (this.app as any).freshBody()
            : document.createElement("body")
        this.dom.classList.add("fw-scrollable")
        this.dom.innerHTML = `<div id="fw-wait" class="">
            <i class="fa fa-spinner fa-pulse"></i>
        </div>
        <nav id="headerbar"><div>
            <div id="close-document-top" title="${gettext("Close the template without saving and return to the overview")}">
                <span class="fw-link-text close">
                    <i class="fa fa-times"></i>
                </span>
            </div>
            <div id="document-top">
                <h1>${gettext("Template Editor")}</h1>
            </div>
        </div>
        <div>
            <div class="fw-contents template-editor-wrapper">
                <div id="template-editor"></div>
                <ul class="fw-errorlist"></ul>
                <div class="fw-dialog-buttonset template-editor-actions">
                    <div id="template-actions"></div>
                    <button type="button" class="fw-orange fw-button fw-dialog-titlebar-button ui-corner-all ui-widget close">
                        ${gettext("Close")}
                    </button>
                </div>
            </div>
        </div>`
        if (!this.dom.isConnected) document.body = this.dom
        setDocTitle(gettext("Template Editor"), this.app)
        const feedbackTab = new FeedbackTab(this.app)
        feedbackTab.init()
    }

    /**
     * The designer is presented in a dialog with the three designer tabs
     * (boards 61–64). Save and Cancel live in the title bar. Save stays
     * disabled until the template has been changed (design 5).
     */
    private openDialog(): void {
        const setSaveEnabled = (enabled: boolean) => {
            const saveBtn = this.dialog?.dialogEl.querySelector(
                "#template-editor-save"
            )
            if (!saveBtn) {
                return
            }
            saveBtn.classList.toggle("fw-disabled", !enabled)
            if (enabled) {
                saveBtn.removeAttribute("disabled")
            } else {
                saveBtn.setAttribute("disabled", "")
            }
        }
        const dialog = new Dialog({
            id: "template-editor-dialog",
            title: gettext("Edit template"),
            width: 960,
            scroll: true,
            buttonsTop: true,
            body: '<div id="template-editor"></div><ul class="fw-errorlist"></ul>',
            onClose: () => this.app.goTo("/templates/"),
            buttons: [
                {
                    id: "template-editor-save",
                    text: gettext("Save"),
                    classes: "fw-green fw-dialog-button-primary",
                    disabled: true,
                    click: () => {
                        this.save().then(() => {
                            setSaveEnabled(false)
                            dialog.close()
                        })
                    }
                },
                {
                    id: "template-editor-cancel",
                    text: gettext("Cancel"),
                    classes: "fw-dialog-button-link",
                    click: () => dialog.close()
                }
            ]
        })
        this.dialog = dialog
        dialog.open()

        this.templateDesigner = new DocumentTemplateDesigner(
            this.id,
            this.template.title,
            this.template.content,
            this.template.document_styles,
            this.citationStyles,
            this.template.export_templates,
            dialog.dialogEl.querySelector("#template-editor") as HTMLElement,
            this.app.apiConnectors.documentTemplate,
            {
                tabs: true,
                onChange: () => setSaveEnabled(true)
            }
        )
        this.templateDesigner.init()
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
                    onActivate: () => this.save()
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
        this.dialog?.close()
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
