import {keyName} from "w3c-keyname"

import {
    dropdownSelect,
    ensureCSS,
    escapeText,
    NavigationDrawer,
    whenReady
} from "fwtoolkit"
import {siteMenuDrawerTemplate} from "./templates.js"
import {ProfileDialog} from "../user/profile/dialog.js"
import type {FrontendApp, MenuPlugins, NavItem, SiteMenuLike} from "../types.js"

// Site navigation on overview pages (Design 5): a menu button in the header
// opens a drawer listing the site sections instead of the old horizontal
// header menu.

export const SITE_MENU_SHORTCUT = "Alt-h"
export const USER_PROFILE_SHORTCUT = "Alt-p"
export const USER_CONTACTS_SHORTCUT = "Alt-a"

const ALT_SHORTCUTS_CLASS = "fw-alt-shortcuts-visible"

export class SiteMenu implements SiteMenuLike {
    app: FrontendApp
    activeItem: string | undefined
    navItems: NavItem[]
    listeners: {
        onKeydown?: (event: KeyboardEvent) => void
        onKeyup?: (event: KeyboardEvent) => void
        onBlur?: () => void
    }
    keyboardShortcuts: Map<string, NavItem>
    plugins?: Record<string, {init(): void}>
    drawer?: NavigationDrawer
    menuButton?: HTMLButtonElement

    constructor(app: FrontendApp, activeItem?: string) {
        this.app = app
        this.activeItem = activeItem
        this.navItems = [
            {
                text: gettext("Documents"),
                url: "/",
                title: gettext("edit documents"),
                id: "documents",
                order: 0,
                keys: "Alt-d"
            },
            {
                text: gettext("Bibliography"),
                url: "/bibliography/",
                title: gettext("manage bibliography library"),
                id: "bibliography",
                order: 1,
                keys: "Alt-b"
            },
            {
                text: gettext("Images"),
                url: "/usermedia/",
                title: gettext("manage image files"),
                id: "images",
                order: 2,
                keys: "Alt-m"
            }
        ]
        this.listeners = {}
        this.keyboardShortcuts = new Map()
    }

    init(): void {
        this.activatePlugins()
        this.setupKeyboardShortcuts()
        const currentActive = this.navItems.find(
            item => item.id === this.activeItem
        )
        if (currentActive) {
            currentActive.active = true
        }

        whenReady().then(() => {
            this.sortMenu()
            this.renderPageTitle()
            this.renderMenu()
            this.bindPreferencePullDown()
            this.bindKeyboardNavigation()
        })
    }

    setupKeyboardShortcuts(): void {
        this.navItems.forEach(navItem => {
            if (navItem.keys) {
                this.keyboardShortcuts.set(navItem.keys.toLowerCase(), navItem)
            }
        })
    }

    bindKeyboardNavigation(): void {
        this.listeners.onKeydown = event => this.onKeydown(event)
        document.body.addEventListener("keydown", this.listeners.onKeydown)
        this.listeners.onKeyup = event => this.onKeyup(event)
        document.body.addEventListener("keyup", this.listeners.onKeyup)
        this.listeners.onBlur = () => this.setShortcutHintsVisible(false)
        window.addEventListener("blur", this.listeners.onBlur)
    }

    setShortcutHintsVisible(visible: boolean): void {
        document.body.classList.toggle(ALT_SHORTCUTS_CLASS, visible)
    }

    onKeydown(event: KeyboardEvent): void {
        if (event.key === "Alt" || event.altKey) {
            this.setShortcutHintsVisible(true)
        }
        if (!event.altKey || event.repeat) {
            return
        }
        const name = keyName(event)
        const shortcut = "alt-" + name.toLowerCase()
        if (shortcut === SITE_MENU_SHORTCUT.toLowerCase()) {
            event.preventDefault()
            event.stopPropagation()
            if (this.drawer?.isOpen()) {
                this.drawer.close()
            } else {
                this.drawer?.open()
            }
            return
        }
        if (shortcut === USER_PROFILE_SHORTCUT.toLowerCase()) {
            event.preventDefault()
            event.stopPropagation()
            this.openProfileDialog()
            return
        }
        if (shortcut === USER_CONTACTS_SHORTCUT.toLowerCase()) {
            event.preventDefault()
            event.stopPropagation()
            this.openContacts()
            return
        }
        const navItem = this.keyboardShortcuts.get(shortcut)
        if (navItem) {
            event.preventDefault()
            event.stopPropagation()
            this.drawer?.close()
            this.app.goTo(navItem.url)
        }
    }

    onKeyup(event: KeyboardEvent): void {
        if (event.key === "Alt" || !event.altKey) {
            this.setShortcutHintsVisible(false)
        }
    }

    formatShortcut(shortcut: string): string {
        return shortcut
            .split("-")
            .map((part, index) =>
                index === 0 ? part : part.toUpperCase()
            )
            .join("+")
    }

    getShortcutHintHTML(shortcut: string, label?: string): string {
        const keys = this.formatShortcut(shortcut)
            .split("+")
            .map(
                key =>
                    `<kbd class="fw-shortcut-key">${escapeText(key)}</kbd>`
            )
            .join('<span class="fw-shortcut-plus" aria-hidden="true">+</span>')
        return `<span class="fw-shortcut-hint">${keys}${
            label
                ? `<span class="fw-shortcut-label">${escapeText(label)}</span>`
                : ""
        }</span>`
    }

    sortMenu(): void {
        this.navItems.sort((a, b) => a.order - b.order)
    }

    renderPageTitle(): void {
        const titleEl = document.querySelector(
            ".fw-header .fw-page-title"
        ) as HTMLElement | null
        const active = this.navItems.find(item => item.active)
        if (titleEl) {
            titleEl.textContent = active ? active.text : ""
        }
    }

    renderMenu(): void {
        const container = document.querySelector(
            ".fw-header .fw-container"
        ) as HTMLElement | null
        if (!container) {
            return
        }
        ensureCSS(staticUrl("css/fwtoolkit/navigation_list.css"))

        const button = document.createElement("button")
        button.type = "button"
        button.id = "fw-site-menu-btn"
        button.className = "fw-site-menu-btn"
        button.title = `${gettext("Menu")} (${SITE_MENU_SHORTCUT})`
        button.setAttribute(
            "aria-label",
            `${gettext("Menu")} (${SITE_MENU_SHORTCUT})`
        )
        button.setAttribute("aria-keyshortcuts", SITE_MENU_SHORTCUT)
        button.setAttribute("aria-haspopup", "dialog")
        button.setAttribute("aria-expanded", "false")
        button.setAttribute("aria-controls", "fw-site-menu-drawer")
        button.innerHTML = `<i class="fa-solid fa-ellipsis-vertical" aria-hidden="true"></i>
            <span class="fw-shortcut-tooltip fw-site-menu-shortcut-tooltip" aria-hidden="true">
                ${this.getShortcutHintHTML(SITE_MENU_SHORTCUT, gettext("Menu"))}
            </span>`
        container.prepend(button)
        this.menuButton = button

        const content = document.createElement("nav")
        content.setAttribute("aria-label", gettext("Site navigation"))
        content.innerHTML = siteMenuDrawerTemplate({
            navItems: this.navItems,
            getAccessKeyHTML: (text, keys) => this.getAccessKeyHTML(text, keys)
        })

        content.addEventListener("keydown", event => {
            const links = Array.from(
                content.querySelectorAll<HTMLAnchorElement>("a[href]")
            )
            const currentIndex = links.indexOf(
                document.activeElement as HTMLAnchorElement
            )
            if (currentIndex === -1) {
                return
            }
            let nextIndex: number | undefined
            switch (event.key) {
                case "ArrowDown":
                    nextIndex = (currentIndex + 1) % links.length
                    break
                case "ArrowUp":
                    nextIndex =
                        (currentIndex - 1 + links.length) % links.length
                    break
                case "Home":
                    nextIndex = 0
                    break
                case "End":
                    nextIndex = links.length - 1
                    break
                default:
                    return
            }
            event.preventDefault()
            links[nextIndex]?.focus()
        })

        this.drawer = new NavigationDrawer({
            id: "fw-site-menu-drawer",
            label: gettext("Site navigation"),
            content,
            modal: true,
            initialFocus: ".fw-navigation-list a",
            restoreFocus: button,
            onOpenChange: ({open}) => {
                button.setAttribute("aria-expanded", String(open))
            }
        })
        this.drawer.element.classList.add("fw-site-menu-drawer")

        // Close the drawer when a navigation item is chosen. On a full page
        // reload the drawer disappears with the old body, but for client-side
        // navigation (including choosing the page already shown) the drawer
        // must be dismissed explicitly so its modal backdrop does not keep
        // intercepting clicks.
        content.addEventListener("click", event => {
            const target = event.target as HTMLElement
            if (target.closest("a[href]")) {
                this.drawer?.close()
            }
        })

        button.addEventListener("click", () => {
            if (this.drawer?.isOpen()) {
                this.drawer.close()
            } else {
                this.drawer?.open()
            }
        })
    }

    openProfileDialog(): void {
        // The menu is constructed with either the App or a config object
        // depending on the page; both expose a `config` (App) or are a config
        // (which carries user + profilePlugins) that the dialog needs.
        const appAny = this.app as any
        const config: FrontendApp = (
            appAny.user ? this.app : appAny.config
        ) as FrontendApp
        const profileDialog = new ProfileDialog({
            app: config,
            user: config.user as any,
            socialaccount_providers: config.socialaccount_providers ?? [],
            profilePlugins: (config.profilePlugins as any) ?? []
        })
        profileDialog.open()
    }

    openContacts(): void {
        this.app.goTo("/user/contacts/")
    }

    logout(): void {
        // Clear all E2EE data from sessionStorage (document keys, passwords,
        // decrypted titles, and passphrase keys).
        for (let i = sessionStorage.length - 1; i >= 0; i--) {
            const key = sessionStorage.key(i)
            if (key && key.startsWith("e2ee_")) {
                sessionStorage.removeItem(key)
            }
        }
        this.app.apiConnectors.auth.logout().then(() => {
            window.location.href =
                this.app.routes[""].app === "document"
                    ? "/"
                    : "/documents/"
        })
    }

    decorateUserMenu(
        pulldown: HTMLElement,
        button: HTMLElement | false
    ): void {
        const profileOption = pulldown.querySelector<HTMLElement>(
            '[data-value="profile"]'
        )
        if (
            profileOption &&
            !profileOption.querySelector(".fw-menu-shortcut-label")
        ) {
            profileOption.insertAdjacentHTML(
                "beforeend",
                `<span class="fw-menu-shortcut-label" aria-hidden="true">${escapeText(
                    this.formatShortcut(USER_PROFILE_SHORTCUT)
                )}</span>`
            )
        }
        const contactsOption = pulldown.querySelector<HTMLElement>(
            '[data-value="contacts"]'
        )
        if (
            contactsOption &&
            !contactsOption.querySelector(".fw-menu-shortcut-label")
        ) {
            contactsOption.insertAdjacentHTML(
                "beforeend",
                `<span class="fw-menu-shortcut-label" aria-hidden="true">${escapeText(
                    this.formatShortcut(USER_CONTACTS_SHORTCUT)
                )}</span>`
            )
        }

        if (button) {
            const label = gettext("User menu")
            const shortcutInfo = `${USER_PROFILE_SHORTCUT} ${gettext("Profile")}, ${USER_CONTACTS_SHORTCUT} ${gettext("Contacts")}`
            button.setAttribute("title", `${label} (${shortcutInfo})`)
            button.setAttribute("aria-label", `${label} (${shortcutInfo})`)
            button.setAttribute(
                "aria-keyshortcuts",
                `${USER_PROFILE_SHORTCUT} ${USER_CONTACTS_SHORTCUT}`
            )
        }

        const container = document.getElementById("user-preferences")
        if (
            container &&
            !container.querySelector(".fw-user-shortcut-hints")
        ) {
            container.insertAdjacentHTML(
                "beforeend",
                `<div class="fw-shortcut-tooltip fw-user-shortcut-hints" aria-hidden="true">
                    ${this.getShortcutHintHTML(
                        USER_PROFILE_SHORTCUT,
                        gettext("Profile")
                    )}
                    ${this.getShortcutHintHTML(
                        USER_CONTACTS_SHORTCUT,
                        gettext("Contacts")
                    )}
                </div>`
            )
        }
    }

    bindPreferencePullDown(): void {
        const pulldown = document.getElementById("user-preferences-pulldown")
        const button =
            document.getElementById("preferences-btn") || false
        if (!pulldown) {
            return
        }
        this.decorateUserMenu(pulldown, button)
        dropdownSelect(pulldown as unknown as HTMLSelectElement, {
            button,
            onChange: value => {
                switch (value) {
                    case "profile":
                        this.openProfileDialog()
                        break
                    case "contacts":
                        this.openContacts()
                        break
                    case "logout":
                        this.logout()
                        break
                }
            }
        })
    }

    activatePlugins(): void {
        // Add plugins, but only once.
        if (!this.plugins) {
            this.plugins = {}
        }
        const pluginInstances = this.plugins

        const plugins: MenuPlugins = this.app.menuPlugins || []

        plugins.forEach(([app, plugin]) => {
            if (!this.app.settings.APPS.includes(app)) {
                return
            }
            Object.values(plugin).forEach(pluginExport => {
                if (typeof pluginExport === "function") {
                    pluginInstances[pluginExport.name] = new pluginExport(this)
                    pluginInstances[pluginExport.name].init()
                }
            })
        })
    }

    destroy(): void {
        document.body.removeEventListener(
            "keydown",
            this.listeners.onKeydown as EventListener
        )
        if (this.listeners.onKeyup) {
            document.body.removeEventListener("keyup", this.listeners.onKeyup)
        }
        if (this.listeners.onBlur) {
            window.removeEventListener("blur", this.listeners.onBlur)
        }
        this.setShortcutHintsVisible(false)
        this.listeners = {}
        this.drawer?.destroy()
        this.drawer = undefined
        this.menuButton?.remove()
        this.menuButton = undefined
        document.querySelector(".fw-user-shortcut-hints")?.remove()
    }

    getAccessKeyHTML(text: string, accessKey?: string): string {
        if (!accessKey) {
            return text
        }
        const key = accessKey.split("-")[1] // Get the key part after "Alt-"
        const index = text.toLowerCase().indexOf(key.toLowerCase())
        if (index === -1) {
            return text
        }
        return `${text.substring(0, index)}<span class="fw-access-key">${text.charAt(index)}</span>${text.substring(index + 1)}`
    }
}
