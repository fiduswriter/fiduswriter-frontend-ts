import {keyName} from "w3c-keyname"

import {dropdownSelect, ensureCSS, NavigationDrawer, whenReady} from "fwtoolkit"
import {siteMenuDrawerTemplate} from "./templates.js"
import {ProfileDialog} from "../user/profile/dialog.js"
import type {FrontendApp, MenuPlugins, NavItem, SiteMenuLike} from "../types.js"

// Site navigation on overview pages (Design 5): a menu button in the header
// opens a drawer listing the site sections instead of the old horizontal
// header menu.

export class SiteMenu implements SiteMenuLike {
    app: FrontendApp
    activeItem: string | undefined
    navItems: NavItem[]
    listeners: {onKeydown?: (event: KeyboardEvent) => void}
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
    }

    onKeydown(event: KeyboardEvent): void {
        if (!event.altKey) {
            return
        }
        const name = keyName(event)
        const shortcut = "alt-" + name.toLowerCase()
        const navItem = this.keyboardShortcuts.get(shortcut)
        if (navItem) {
            event.preventDefault()
            event.stopPropagation()
            this.app.goTo(navItem.url)
        }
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
        button.title = gettext("Menu")
        button.setAttribute("aria-label", gettext("Menu"))
        button.setAttribute("aria-haspopup", "dialog")
        button.setAttribute("aria-expanded", "false")
        button.setAttribute("aria-controls", "fw-site-menu-drawer")
        button.innerHTML =
            '<i class="fa-solid fa-ellipsis-vertical" aria-hidden="true"></i>'
        container.prepend(button)
        this.menuButton = button

        const content = document.createElement("nav")
        content.setAttribute("aria-label", gettext("Site navigation"))
        content.innerHTML = siteMenuDrawerTemplate({
            navItems: this.navItems,
            getAccessKeyHTML: (text, keys) => this.getAccessKeyHTML(text, keys)
        })

        this.drawer = new NavigationDrawer({
            id: "fw-site-menu-drawer",
            label: gettext("Site navigation"),
            content,
            modal: true,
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

    bindPreferencePullDown(): void {
        const pulldown = document.getElementById(
            "user-preferences-pulldown"
        ) as HTMLSelectElement
        const button =
            document.getElementById("preferences-btn") || false
        dropdownSelect(pulldown, {
            button,
            onChange: value => {
                switch (value) {
                    case "profile": {
                        // The menu is constructed with either the App or a
                        // config object depending on the page; both expose a
                        // `config` (App) or are a config (which carries user +
                        // profilePlugins) that the dialog needs.
                        const appAny = this.app as any
                        const config: FrontendApp =
                            (appAny.user ? this.app : appAny.config) as FrontendApp
                        const profileDialog = new ProfileDialog({
                            app: config,
                            user: config.user as any,
                            socialaccount_providers:
                                config.socialaccount_providers ?? [],
                            profilePlugins:
                                (config.profilePlugins as any) ?? []
                        })
                        profileDialog.open()
                        break
                    }
                    case "contacts":
                        this.app.goTo("/user/contacts/")
                        break
                    case "logout":
                        // Clear all E2EE data from sessionStorage (document keys,
                        // passwords, decrypted titles, and passphrase keys).
                        for (let i = sessionStorage.length - 1; i >= 0; i--) {
                            const key = sessionStorage.key(i)
                            if (key && key.startsWith("e2ee_")) {
                                sessionStorage.removeItem(key)
                            }
                        }
                        this.app.apiConnectors.auth
                            .logout()
                            .then(() => {
                            window.location.href =
                                this.app.routes[""].app === "document"
                                    ? "/"
                                    : "/documents/"
                        })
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
        this.listeners = {}
        this.drawer?.destroy()
        this.drawer = undefined
        this.menuButton?.remove()
        this.menuButton = undefined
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
