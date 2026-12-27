import {describe, expect, jest, test, beforeEach} from "@jest/globals"

const drawers: MockNavigationDrawer[] = []
const profileDialogs: MockProfileDialog[] = []

class MockProfileDialog {
    options: Record<string, unknown>
    openCalls = 0

    constructor(options: Record<string, unknown>) {
        this.options = options
        profileDialogs.push(this)
    }

    open(): void {
        this.openCalls++
    }
}

class MockNavigationDrawer {
    options: Record<string, any>
    element = document.createElement("div")
    openCalls = 0
    closeCalls = 0
    private opened = false

    constructor(options: Record<string, any>) {
        this.options = options
        drawers.push(this)
    }

    open(): void {
        this.openCalls++
        this.opened = true
    }

    close(): void {
        this.closeCalls++
        this.opened = false
    }

    isOpen(): boolean {
        return this.opened
    }

    destroy(): void {
        this.element.remove()
    }
}

jest.unstable_mockModule("fwtoolkit", () => ({
    dropdownSelect: jest.fn(),
    ensureCSS: jest.fn(),
    escapeText: (text: string) => text,
    NavigationDrawer: MockNavigationDrawer,
    whenReady: () => Promise.resolve()
}))

jest.unstable_mockModule("../src/user/profile/dialog.js", () => ({
    ProfileDialog: MockProfileDialog
}))

const {SiteMenu} = await import("../src/menu/index.js")

const makeMenu = () => {
    const app = {
        user: {username: "Test", emails: []},
        socialaccount_providers: [],
        goTo: jest.fn()
    }
    const menu = new SiteMenu(app as never, "documents")
    menu.setupKeyboardShortcuts()
    ;(menu as any).drawer = new MockNavigationDrawer({})
    return {app, menu}
}

beforeEach(() => {
    document.body.innerHTML = ""
    drawers.length = 0
    profileDialogs.length = 0
    ;(globalThis as Record<string, unknown>).gettext = (text: string) => text
    ;(globalThis as Record<string, unknown>).staticUrl = (path: string) => path
})

describe("SiteMenu keyboard shortcut", () => {
    test("Alt-h opens and closes the main menu drawer", () => {
        const {menu} = makeMenu()
        const event = new KeyboardEvent("keydown", {
            key: "h",
            altKey: true,
            cancelable: true
        })
        menu.onKeydown(event)
        expect(event.defaultPrevented).toBe(true)
        expect((menu as any).drawer.openCalls).toBe(1)

        menu.onKeydown(event)
        expect((menu as any).drawer.closeCalls).toBe(1)
    })

    test("the existing navigation shortcuts still navigate directly", () => {
        const {app, menu} = makeMenu()
        const event = new KeyboardEvent("keydown", {
            key: "d",
            altKey: true,
            cancelable: true
        })
        menu.onKeydown(event)
        expect(app.goTo).toHaveBeenCalledWith("/")
    })
})

describe("SiteMenu user menu shortcuts and hints", () => {
    test("Alt-p opens the profile preferences dialog", () => {
        const {menu} = makeMenu()
        const event = new KeyboardEvent("keydown", {
            key: "p",
            altKey: true,
            cancelable: true
        })
        menu.onKeydown(event)
        expect(event.defaultPrevented).toBe(true)
        expect(profileDialogs).toHaveLength(1)
        expect(profileDialogs[0].openCalls).toBe(1)
        expect(profileDialogs[0].options.user).toEqual({
            username: "Test",
            emails: []
        })
    })

    test("Alt-a navigates to the contacts page", () => {
        const {app, menu} = makeMenu()
        const event = new KeyboardEvent("keydown", {
            key: "a",
            altKey: true,
            cancelable: true
        })
        menu.onKeydown(event)
        expect(event.defaultPrevented).toBe(true)
        expect(app.goTo).toHaveBeenCalledWith("/user/contacts/")
    })

    test("holding Alt toggles the shortcut hint class", () => {
        const {menu} = makeMenu()
        menu.onKeydown(new KeyboardEvent("keydown", {key: "Alt"}))
        expect(
            document.body.classList.contains("fw-alt-shortcuts-visible")
        ).toBe(true)
        menu.onKeyup(new KeyboardEvent("keyup", {key: "Alt"}))
        expect(
            document.body.classList.contains("fw-alt-shortcuts-visible")
        ).toBe(false)
    })

    test("renders shortcut hints and accessible shortcut attributes", () => {
        document.body.innerHTML = `
            <header class="fw-header">
                <div class="fw-container"></div>
            </header>
            <div id="user-preferences">
                <div id="preferences-btn" class="fw-button"></div>
                <div id="user-preferences-pulldown" class="fw-pulldown">
                    <div data-value="profile">Profile</div>
                    <div data-value="contacts">Contacts</div>
                    <div data-value="logout">Log out</div>
                </div>
            </div>
        `
        const {menu} = makeMenu()
        menu.renderMenu()
        menu.bindPreferencePullDown()

        const menuButton = document.querySelector("#fw-site-menu-btn")!
        expect(menuButton.getAttribute("aria-keyshortcuts")).toBe("Alt-h")
        expect(
            menuButton.querySelector(".fw-site-menu-shortcut-tooltip")
        ).not.toBeNull()

        const preferencesButton = document.querySelector("#preferences-btn")!
        expect(preferencesButton.getAttribute("aria-keyshortcuts")).toBe(
            "Alt-p Alt-a"
        )
        expect(preferencesButton.getAttribute("aria-label")).toContain(
            "Alt-p"
        )
        expect(
            document.querySelectorAll(".fw-user-shortcut-hints .fw-shortcut-hint")
        ).toHaveLength(2)
        expect(
            document.querySelector(
                '[data-value="profile"] .fw-menu-shortcut-label'
            )?.textContent
        ).toBe("Alt+P")
        expect(
            document.querySelector(
                '[data-value="contacts"] .fw-menu-shortcut-label'
            )?.textContent
        ).toBe("Alt+A")
    })
})
