import {DocumentAccessRightsDialog} from "@fiduswriter/editor/documents/access_rights/index"
import {FileDialog, NewFolderDialog, addAlert} from "fwtoolkit"

import type {DocumentOverview} from "./index.js"

interface BulkMenuItem {
    title: string
    tooltip: string
    action: (overview: DocumentOverview) => void
    disabled: (overview: DocumentOverview) => boolean
    order: number
    id?: string
}

interface MenuItem {
    type: string
    id?: string
    title: string
    keys?: string
    action?: (overview: DocumentOverview) => void
    icon?: string
    input?: (overview: DocumentOverview, text: string) => void
    order: number
    content?: Array<Record<string, unknown>>
    disabled?: (overview: DocumentOverview) => boolean
}

export interface MenuModel {
    content: (MenuItem | BulkMenuItem)[]
}

export const bulkMenuModel = (): MenuModel => ({
    content: [
        {
            title: gettext("Move selected"),
            tooltip: gettext("Move the documents that have been selected."),
            action: overview => {
                const ids = overview.getSelected()
                const docs = ids.map(id =>
                    overview.documentList.find(doc => doc.id === id)
                )
                if (docs.length) {
                    const dialog = new FileDialog({
                        title:
                            docs.length > 1
                                ? gettext("Move documents")
                                : gettext("Move document"),
                        movingFiles: docs,
                        allFiles: overview.documentList,
                        moveFunction: (id: number, _title: string, path: string) =>
                            overview.app.apiConnectors.document.moveDocument({
                                id,
                                path
                            }),
                        successMessage: gettext("Document has been moved"),
                        errorMessage: gettext("Could not move document"),
                        succcessCallback: (file: Record<string, unknown>, path: string) => {
                            file.path = path
                            overview.initTable()
                        }
                    } as any)
                    dialog.init()
                }
            },
            disabled: overview =>
                !overview.getSelected().length || overview.app.isOffline(),
            order: 1
        },
        {
            title: gettext("Share selected"),
            tooltip: gettext("Share the documents that have been selected."),
            action: overview => {
                const ids = overview.getSelected()
                const ownIds = ids.filter(
                    id =>
                        overview.documentList.find(doc => doc.id === id)
                            ?.is_owner
                )
                if (ownIds.length !== ids.length) {
                    addAlert(
                        "error",
                        gettext("You cannot share documents of other users")
                    )
                }
                if (ownIds.length) {
                    const e2ee = ownIds.some(
                        id =>
                            overview.documentList.find(doc => doc.id === id)
                                ?.e2ee
                    )
                    const dialog = new DocumentAccessRightsDialog(
                        ids,
                        overview.contacts as any,
                        ((memberDetails: Record<string, unknown>) =>
                            overview.contacts.push(memberDetails as any)) as any,
                        e2ee,
                        "",
                        null as any,
                        overview.app.settings,
                        true,
                        overview.app.apiConnectors.contacts,
                        overview.app.apiConnectors.document
                    )
                    dialog.init()
                }
            },
            disabled: overview =>
                !overview.getSelected().length || overview.app.isOffline(),
            order: 1
        },
        {
            title: gettext("Copy selected"),
            tooltip: gettext("Copy the documents that have been selected."),
            action: overview => {
                const ids = overview.getSelected()
                if (ids.length) {
                    overview.mod.actions!.copyFiles(ids)
                }
            },
            disabled: overview =>
                !overview.getSelected().length || overview.app.isOffline(),
            order: 2
        },
        {
            title: gettext("Export selected as Epub"),
            tooltip: gettext(
                "Export the documents that have been selected as Epub files."
            ),
            action: overview => {
                const ids = overview.getSelected()
                if (ids.length) {
                    overview.mod.actions!.downloadEpubFiles(ids)
                }
            },
            disabled: overview =>
                !overview.getSelected().length || overview.app.isOffline(),
            order: 3
        },
        {
            title: gettext("Export selected as PDF"),
            tooltip: gettext(
                "Export the documents that have been selected as PDF files."
            ),
            action: overview => {
                const ids = overview.getSelected()
                if (ids.length) {
                    overview.mod.actions!.downloadPdfFiles(ids)
                }
            },
            disabled: overview =>
                !overview.getSelected().length || overview.app.isOffline(),
            order: 4
        },
        {
            title: gettext("Export selected as HTML"),
            tooltip: gettext(
                "Export the documents that have been selected as HTML files."
            ),
            action: overview => {
                const ids = overview.getSelected()
                if (ids.length) {
                    overview.mod.actions!.downloadHTMLFiles(ids)
                }
            },
            disabled: overview =>
                !overview.getSelected().length || overview.app.isOffline(),
            order: 4
        },
        {
            title: gettext("Export selected as LaTeX"),
            tooltip: gettext(
                "Export the documents that have been selected as LaTeX files."
            ),
            action: overview => {
                const ids = overview.getSelected()
                if (ids.length) {
                    overview.mod.actions!.downloadLatexFiles(ids)
                }
            },
            disabled: overview =>
                !overview.getSelected().length || overview.app.isOffline(),
            order: 5
        },
        {
            title: gettext("Export selected as JATS"),
            tooltip: gettext(
                "Export the documents that have been selected as JATS files."
            ),
            action: overview => {
                const ids = overview.getSelected()
                if (ids.length) {
                    overview.mod.actions!.downloadJATSFiles(ids)
                }
            },
            disabled: overview =>
                !overview.getSelected().length || overview.app.isOffline(),
            order: 6
        },
        {
            title: gettext("Export selected as BITS"),
            tooltip: gettext(
                "Export the documents that have been selected as BITS files."
            ),
            action: overview => {
                const ids = overview.getSelected()
                if (ids.length) {
                    overview.mod.actions!.downloadBITSFiles(ids)
                }
            },
            disabled: overview =>
                !overview.getSelected().length || overview.app.isOffline(),
            order: 7
        },
        {
            title: gettext("Export selected as TEI"),
            tooltip: gettext(
                "Export the documents that have been selected as TEI files."
            ),
            action: overview => {
                const ids = overview.getSelected()
                if (ids.length) {
                    overview.mod.actions!.downloadTEIFiles(ids)
                }
            },
            disabled: overview =>
                !overview.getSelected().length || overview.app.isOffline(),
            order: 8
        },
        {
            title: gettext("Export selected as Markdown"),
            tooltip: gettext(
                "Export the documents that have been selected as Markdown files."
            ),
            action: overview => {
                const ids = overview.getSelected()
                if (ids.length) {
                    overview.mod.actions!.downloadMarkdownFiles(ids)
                }
            },
            disabled: overview =>
                !overview.getSelected().length || overview.app.isOffline(),
            order: 9
        },
        {
            title: gettext("Export selected as Typst"),
            tooltip: gettext(
                "Export the documents that have been selected as Typst files."
            ),
            action: overview => {
                const ids = overview.getSelected()
                if (ids.length) {
                    overview.mod.actions!.downloadTypstFiles(ids)
                }
            },
            disabled: overview =>
                !overview.getSelected().length || overview.app.isOffline(),
            order: 10
        },
        {
            title: gettext("Export selected as FIDUS"),
            tooltip: gettext(
                "Export the documents that have been selected as FIDUS files including their templates."
            ),
            action: overview => {
                const ids = overview.getSelected()
                if (ids.length) {
                    overview.mod.actions!.downloadNativeFiles(ids)
                }
            },
            disabled: overview =>
                !overview.getSelected().length || overview.app.isOffline(),
            order: 10
        },
        {
            title: gettext("Export selected as Slim FIDUS"),
            tooltip: gettext(
                "Export the documents that have been selected as FIDUS files without their templates."
            ),
            action: overview => {
                const ids = overview.getSelected()
                if (ids.length) {
                    overview.mod.actions!.downloadSlimNativeFiles(ids)
                }
            },
            disabled: overview =>
                !overview.getSelected().length || overview.app.isOffline(),
            order: 11
        },
        {
            title: gettext("Delete selected"),
            tooltip: gettext("Delete the documents that have been selected."),
            action: overview => {
                const ids = overview.getSelected()
                const ownIds = ids.filter(
                    id =>
                        overview.documentList.find(doc => doc.id === id)
                            ?.is_owner
                )
                if (ownIds.length !== ids.length) {
                    addAlert(
                        "error",
                        gettext("You cannot delete documents of other users")
                    )
                }
                if (ownIds.length) {
                    overview.mod.actions!.deleteDocumentDialog(
                        ownIds,
                        overview.app
                    )
                }
            },
            disabled: overview =>
                !overview.getSelected().length || overview.app.isOffline(),
            order: 12
        }
    ]
})

let currentlySearching = false

export const menuModel = (): MenuModel => ({
    content: [
        {
            type: "text",
            id: "new_document",
            title: gettext("Create new document"),
            keys: "Alt-n",
            action: overview => overview.goToNewDocument("new"),
            order: 1
        },
        {
            type: "text",
            title: gettext("Create new folder"),
            keys: "Alt-f",
            action: overview => {
                const dialog = new NewFolderDialog((folderName: string) => {
                    overview.path = overview.path + folderName + "/"
                    window.history.pushState(
                        {},
                        "",
                        "/documents" + overview.path
                    )
                    overview.initTable()
                })
                dialog.open()
            },
            order: 2
        },
        {
            type: "text",
            id: "import_document",
            title: gettext("Import document"),
            keys: "Alt-i",
            action: overview => overview.mod.actions!.importDocument(),
            order: 3
        },
        {
            type: "dropdown",
            id: "doc_type_selector",
            title: gettext("All document types"),
            keys: "Alt-t",
            content: [
                {
                    title: gettext("All document types"),
                    action: (overview: DocumentOverview) =>
                        overview.filterByDocumentType(null)
                }
            ],
            order: 4
        },
        {
            type: "search",
            icon: "search",
            title: gettext("Search documents"),
            keys: "Alt-s",
            input: (overview, text) => {
                if (text.length && !currentlySearching) {
                    currentlySearching = true
                    overview.initTable(true)
                    overview.search(text)
                } else if (!text.length && currentlySearching) {
                    currentlySearching = false
                    overview.initTable(false)
                } else if (text.length) {
                    overview.search(text)
                }
            },
            order: 5
        }
    ]
})
