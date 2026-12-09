/**
 * The fwtoolkit test double for the frontend package.
 *
 * It provides every name the frontend and the sibling packages it imports
 * use, so the module graph can be loaded in the test environment.
 */
export class Dialog {
    constructor(options = {}) {
        this.options = options
        this.dialogEl = document.createElement("div")
        this.dialogEl.className = "fw-dialog"
        this.dialogEl.innerHTML = options.body ?? ""
    }

    open() {
        document.body.appendChild(this.dialogEl)
    }

    close() {
        this.dialogEl.remove()
        this.options.onClose?.()
    }
}
export class Datatable {}
export const get = () => {}
export const post = () => {}
export const baseBodyTemplate = () => ""
export const FeedbackTab = class {}
export const SiteMenu = class {}
export const escapeText = (s) => s
export const avatarTemplate = () => ""
export const langName = (code) => code
export const shortFileTitle = (s) => s
export const longFilePath = (s) => s
export const gettext = (s) => s
export const localizeDate = () => ""
export const addDropdown = () => {}
export const whenReady = () => Promise.resolve()
export const ensureCSS = () => {}
export const staticUrl = (path) => path
export const setDocTitle = () => {}
export const activateWait = () => {}
export const deactivateWait = () => {}
export const addAlert = () => {}
export const showSystemMessage = () => {}
export const addProgress = () => {}
export const cancelPromise = () => Promise.resolve()
export const dropdownSelect = () => {}
export const setLanguage = () => {}
export const initFloatingLabels = () => {}
export const apiUrl = (path) => path
export const makeWorker = () => ({})
export const noSpaceTmp = (s) => s
export const interpolate = (fmt) => fmt
export const isSafeLinkHref = () => true
export const enableDatePicker = () => {}
export const setCheckableLabel = () => {}
export const infoTooltip = () => {}
export const faqDialog = () => ({})
export const initSettings = () => {}
export const isActivationEvent = () => false
export const convertDataURIToBlob = () => ({})
export const icon = () => ""
export const getFocusIndex = () => -1
export const setFocusIndex = () => {}
export const findTarget = (event, selector, el = {}) => {
    el.target = event.target.closest(selector)
    if (el.target) {
        event.stopPropagation()
        return true
    }
    return false
}

export class MediaCardGrid {
    constructor(options = {}) {
        this.options = options
        this.element = document.createElement("div")
        this.element.className = "fw-media-card-grid"
        this.items = options.items ?? []
    }

    setItems(items) {
        this.items = items
    }

    destroy() {
        this.element.remove()
    }
}

export class SortControl {
    constructor(options = {}) {
        this.options = options
        this.element = document.createElement("div")
        this.element.className = "fw-dt-sort"
        this.select = document.createElement("select")
        this.element.appendChild(this.select)
        this.value = options.value
    }

    getValue() {
        return this.value
    }

    setValue(value) {
        this.value = value
    }

    getStoredValue() {
        return null
    }

    store() {}
}

export class OverviewDataTable {
    constructor(options = {}) {
        this.options = options
        this.dom = options.dom
        this.table = undefined
        this.dtBulk = undefined
        this.lastSort = {column: 0, dir: "asc"}
    }

    init() {}

    getHeadings() {
        return this.options.headings ?? []
    }

    destroy() {}
}

export class OverviewMenuView {
    constructor(page, model) {
        this.page = page
        this.model = model
    }

    init() {}

    update() {}
}

export class OneTimeCodeField {}
export class BooleanSwitch {
    constructor(options = {}) {
        this.options = options
    }

    init() {}
}
export class DialogTabs {
    constructor(tabs, options = {}) {
        this.tabs = tabs
        this.options = options
    }

    render() {
        return ""
    }

    bind() {}
}
export class FileDialog {}
export class NewFolderDialog {}
export class ActionToolbar {}
export class NavigationDrawer {}
export class WebSocketConnector {}
export class ContentMenu {
    constructor(options = {}) {
        this.options = options
    }

    init() {}
}
export class CheckableList {}
export class InfoRow {}
export class InputList {}
export class InlineInput {}
export class TokenInput {}
export class TypeSwitch {}
export class SelectionDataTable {}
export class DatatableBulk {}
export const ExportFormat = class {}
export const ExportFormatRegistry = class {}
