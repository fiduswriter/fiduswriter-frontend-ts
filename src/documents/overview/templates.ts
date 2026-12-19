import {DialogTabs, escapeText, localizeDate} from "fwtoolkit"

/**
 * Template for the unified document import dialog.
 */
export const importDocumentTemplate = ({
    templateSelector = "",
    e2eeHtml = "",
    supportedFormatsText = ""
}: {
    templateSelector?: string
    e2eeHtml?: string
    supportedFormatsText?: string
}): string =>
    `<form>
        <div class="fw-select-container">
            <div class="fw-select-head">
                <button type="button" class="fw-button fw-light fw-large" id="import-doc-btn">
                    ${gettext("Select a file")}
                </button>
                <label id="import-doc-name" class="ajax-upload-label"></label>
            </div>
            <input id="doc-uploader" type="file" accept=".fidus,.docx,.odt,.json,.zip" style="display: none;">
        </div>
        <div id="import-template-selector-container" style="display: none;">
            ${templateSelector}
        </div>
        ${e2eeHtml}
    </form>
    <div class="fw-note-el">${supportedFormatsText}</div>`

export const deleteFolderCell = ({subdir, ids}: {subdir: string; ids: number[]}): string =>
    `<span class="delete-folder fw-link-text" data-ids="${ids.join(",")}"
        data-title="${escapeText(subdir)}">
        '<i class="fa-solid fa-trash-alt"></i>
</span>`

// Design 5 (boards 09/13): date and time on two lines. The sortable data
// keeps the column sortable by timestamp.
export const dateCell = ({date}: {date: number}): {data: string; text: string} => {
    const theDate = new Date(date * 1000)
    return {
        data: localizeDate(date * 1000, "sortable-date"),
        text: `${theDate.toLocaleString([], {
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        })}<br>${theDate.toLocaleString([], {
            hour: "2-digit",
            minute: "2-digit"
        })}`
    }
}

// Design 5 (board 09): the per-row action kebab. Settings and Delete live
// in the menu; the history icon stays visible next to it. Non-owners get
// the passive access-rights icon instead of the kebab.
export const rowActionsCell = ({
    id,
    isOwner,
    hasRevisions,
    rights
}: {
    id: number | string
    isOwner: boolean
    hasRevisions: boolean
    rights: string
}): string =>
    `<span class="doc-row-actions">
        ${
            hasRevisions
                ? `<span class="revisions fw-link-text" data-id="${id}" title="${gettext("Snapshots")}">
                    <i class="fa-solid fa-clock-rotate-left"></i>
                </span>`
                : ""
        }
        ${
            isOwner
                ? `<span class="doc-row-kebab" data-id="${id}" tabindex="0" role="button"
                    aria-haspopup="true" aria-expanded="false" aria-label="${gettext("More actions")}">
                    <i class="fa-solid fa-ellipsis-vertical"></i>
                </span>
                <span class="fw-pulldown doc-row-menu"><ul>
                    <li><span class="document-settings fw-pulldown-item" data-id="${id}">
                        <i class="fa-solid fa-cog"></i>
                        ${gettext("Settings")}
                    </span></li>
                    <li><span class="delete-document fw-pulldown-item" data-id="${id}">
                        <i class="fa-solid fa-trash-alt"></i>
                        ${gettext("Delete")}
                    </span></li>
                </ul></span>`
                : `<span class="rights" title="${escapeText(rights)}">
                    <i data-id="${id}" class="fw-icon-access-right icon-access-${rights}"></i>
                </span>`
        }
    </span>`

interface DialogPart {
    title: string
    description: string
    template: (params: {doc: Record<string, unknown>}) => string
}

export const documentDialogTemplate = ({
    doc,
    dialogParts
}: {
    doc: Record<string, unknown>
    dialogParts: DialogPart[]
}): string => {
    const tabs = dialogParts.map((part, index) => ({
        id: `docOptionTab${index}`,
        title: part.title,
        description: part.description,
        template: () => part.template({doc})
    }))
    const dialogTabs = new DialogTabs(tabs as any, {
        containerId: "documentoptions-tab"
    })
    return `<div id="document-dialog">${dialogTabs.render()}</div>`
}
