import {baseBodyTemplate} from "../../common/index.js"
import {FeedbackTab} from "../../feedback/index.js"
import {SiteMenu} from "../../menu/index.js"
import {ensureCSS, setDocTitle, whenReady} from "fwtoolkit"

import {ProfileDialog} from "./dialog.js"
import type {FrontendApp, User} from "../../types.js"
import type {PluginList} from "../../app/index.js"

// Re-export the dialog so hosts can open "Configure profile" over any page
// without going through the dedicated host route.
export {ProfileDialog, type ProfileDialogOptions} from "./dialog.js"

/**
 * Thin host page for the profile dialog.
 *
 * Design 5 moved profile configuration into a dialog. The `/user/profile/`
 * route is kept working (bookmarks, deep links, e-mail verification flows) by
 * rendering the standard page chrome and immediately opening the
 * {@link ProfileDialog} over it. When the dialog is closed on this route we
 * return to the documents overview.
 */
export class Profile {
    app: FrontendApp
    user: User & {id?: number}
    socialaccount_providers: Array<Record<string, unknown>>
    profilePlugins: PluginList
    dialog: ProfileDialog

    constructor({
        app,
        user,
        socialaccount_providers,
        profilePlugins = []
    }: {
        app: FrontendApp
        user: User & {id?: number}
        socialaccount_providers: Array<Record<string, unknown>>
        profilePlugins?: PluginList
    }) {
        this.app = app
        this.user = user
        this.socialaccount_providers = socialaccount_providers
        this.profilePlugins = profilePlugins
        this.dialog = new ProfileDialog({
            app,
            user,
            socialaccount_providers,
            profilePlugins,
            onClose: () => {
                if (window.location.pathname === "/user/profile/") {
                    this.app.goTo("/")
                }
            }
        })
    }

    init(): Promise<void> {
        return whenReady().then(() => {
            this.render()
            this.dialog.open()
        })
    }

    render(): void {
        const dom = (this.app as any).freshBody
            ? (this.app as any).freshBody()
            : document.createElement("body")
        dom.classList.add("fw-scrollable")
        // The dialog carries the profile UI; the page behind it keeps the
        // #profile-wrapper marker so deep links and host-page styling behave.
        dom.innerHTML = baseBodyTemplate({
            contents: '<div id="profile-wrapper"></div>',
            user: this.user,
            app: this.app
        })
        if (!dom.isConnected) document.body = dom

        ensureCSS([
            staticUrl("css/show_profile.css"),
            staticUrl("css/two_factor.css")
        ])

        setDocTitle(gettext("Configure profile"), this.app as {name: string})
        const smenu = new SiteMenu(this.app, "")
        smenu.init()
        const feedbackTab = new FeedbackTab(this.app)
        feedbackTab.init()
    }
}
