import {
    BooleanSwitch,
    Dialog,
    DialogTabs,
    activateWait,
    addAlert,
    deactivateWait,
    dropdownSelect,
    ensureCSS,
    findTarget,
    initFloatingLabels
} from "fwtoolkit"

import type {FrontendApp, User} from "../../types.js"
import type {PluginList} from "../../app/index.js"
import {refreshUserChrome} from "../../common/user_util.js"
import {DeleteUserDialog} from "./delete_user.js"
import {
    addEmailDialog,
    changeAvatarDialog,
    changePrimaryEmailDialog,
    changePwdDialog,
    deleteAvatarDialog,
    deleteEmailDialog,
    deleteSocialaccountDialog
} from "./dialogs.js"
import {
    profileAvatarTemplate,
    profileBasicsTemplate,
    profileEditorTemplate,
    profileEmailsTemplate,
    profileLanguageTemplate,
    profilePluginTemplate,
    profileSocialAccountsTemplate
} from "./templates.js"

export interface ProfileDialogOptions {
    app: FrontendApp
    user: User & {id?: number}
    socialaccount_providers: Array<Record<string, unknown>>
    profilePlugins?: PluginList
    onClose?: () => void
}

/**
 * Design 5 "Configure profile" dialog.
 *
 * A tab dialog whose action buttons ("Delete account" and the primary
 * "Confirm") sit in the title bar (`buttonsTop`), matching the design.
 *
 * The class also provides the plugin host surface used by profile plugins
 * (`pluginTemplates`, `clickTargets`, `postRenderHandlers`, `save`, `dom`,
 * `user`, `app`), so existing plugins keep working unchanged.
 */
export class ProfileDialog {
    app: FrontendApp
    user: User & {id?: number}
    socialaccount_providers: Array<Record<string, unknown>>
    pluginTemplates: string[]
    clickTargets: Record<string, (el: Record<string, any>, event: Event) => void>
    postRenderHandlers: Array<() => void>
    plugins: Record<string, {init(): void}> | null
    dom!: HTMLElement
    profilePlugins: PluginList
    dialog: Dialog | null
    dialogTabs: DialogTabs | null
    dirty: boolean
    twoFactorSwitch: BooleanSwitch | null
    twoFactorEnabled: boolean
    onClose: (() => void) | false
    activeTab: number
    redraw = (): void => this.refreshContent()

    constructor({
        app,
        user,
        socialaccount_providers,
        profilePlugins = [],
        onClose
    }: ProfileDialogOptions) {
        this.app = app
        this.user = user
        this.socialaccount_providers = socialaccount_providers
        this.profilePlugins = profilePlugins
        this.pluginTemplates = []
        this.plugins = null
        this.dialog = null
        this.dialogTabs = null
        this.dirty = false
        this.twoFactorSwitch = null
        this.twoFactorEnabled = false
        this.onClose = onClose || false
        this.activeTab = 0
        this.clickTargets = {
            "#add-profile-email": (_el, _event) =>
                addEmailDialog(this.app, this.redraw),
            "#fw-edit-profile-pwd": (_el, _event) =>
                changePwdDialog({username: this.user.username, app: this.app}),
            ".delete-email": (el, _event) =>
                deleteEmailDialog(el.target, this.app, this.redraw),
            ".delete-socialaccount": (el, _event) =>
                deleteSocialaccountDialog(el.target, this.app, this.redraw)
        }

        this.postRenderHandlers = [
            () => {
                dropdownSelect(
                    this.dom.querySelector(
                        "#edit-avatar-pulldown"
                    ) as HTMLSelectElement,
                    {
                        onChange: (value: string | false) => {
                            switch (value) {
                                case "change":
                                    changeAvatarDialog(this.app, this.redraw)
                                    break
                                case "delete":
                                    deleteAvatarDialog(this.app, this.redraw)
                                    break
                            }
                        },
                        button: this.dom.querySelector(
                            "#edit-avatar-btn"
                        ) as HTMLElement | false | undefined
                    }
                )
            },
            () => {
                this.dom
                    .querySelectorAll(".primary-email-radio")
                    .forEach(el =>
                        el.addEventListener("change", () =>
                            changePrimaryEmailDialog(this.app, this.redraw)
                        )
                    )
            }
        ]
        if (this.app.settings.TWO_FACTOR_ENABLED) {
            this.postRenderHandlers.push(() => this.initTwoFactorSwitch())
            this.postRenderHandlers.push(() => this.updateTwoFactorStatus())
        }
        if (
            this.app.settings.E2EE_MODE &&
            this.app.settings.E2EE_MODE !== "disabled"
        ) {
            this.clickTargets["#setup-e2ee-passphrase"] = (_el, _event) => {
                this.setupE2EEPassphrase()
            }
            this.clickTargets["#change-e2ee-passphrase"] = (_el, _event) => {
                this.changeE2EEPassphrase()
            }
            this.clickTargets["#recover-e2ee-passphrase"] = (_el, _event) => {
                this.recoverE2EEPassphrase()
            }

            this.postRenderHandlers.push(() =>
                this.updateE2EEPassphraseStatus()
            )
        }
    }

    activateFidusPlugins(): void {
        if (this.plugins) {
            return
        }
        this.plugins = {}

        this.profilePlugins.forEach(([app, plugin]) => {
            if (!this.app.settings.APPS.includes(app)) {
                return
            }
            Object.values(plugin).forEach(pluginExport => {
                if (typeof pluginExport === "function") {
                    const name = (pluginExport as any).name
                    this.plugins![name] = new (pluginExport as any)(this)
                    this.plugins![name].init()
                }
            })
        })
    }

    open(): void {
        this.activateFidusPlugins()
        ensureCSS([
            staticUrl("css/show_profile.css"),
            staticUrl("css/two_factor.css")
        ])

        this.dialogTabs = new DialogTabs(this.buildTabs(), {
            containerId: "profile-tabs",
            onShow: index => {
                this.activeTab = index
            }
        })

        const dialog = new Dialog({
            id: "profile-dialog",
            title: gettext("Configure profile"),
            width: 820,
            scroll: true,
            buttonsTop: true,
            body: this.dialogTabs.render(),
            onClose: this.onClose,
            buttons: [
                {
                    id: "delete-account",
                    text: gettext("Delete account"),
                    classes: "fw-dialog-button-link",
                    click: () => this.deleteAccount()
                },
                {
                    id: "submit-profile",
                    text: gettext("Confirm"),
                    classes: "fw-green fw-dialog-button-primary",
                    disabled: true,
                    click: () => this.save()
                }
            ]
        })
        this.dialog = dialog
        dialog.open()

        this.dom = dialog.dialogEl.querySelector(
            ".fw-dialog-content"
        ) as HTMLElement
        this.dialogTabs.bind(
            this.dom.querySelector("#profile-tabs") as HTMLElement
        )

        initFloatingLabels(this.dom)

        this.dom.addEventListener("click", (event: Event) => {
            const el: Record<string, any> = {}
            Object.entries(this.clickTargets).find(([selector, handler]) => {
                if (findTarget(event, selector, el)) {
                    handler(el, event)
                    return true
                }
                return false
            })
        })

        const markDirty = () => this.markDirty()
        this.dom.addEventListener("input", markDirty)
        this.dom.addEventListener("change", markDirty)

        this.postRenderHandlers.forEach(handler => handler())
    }

    buildTabs() {
        const settings = this.app.settings as Record<string, any>
        const tabs = [
            {
                id: "profile-tab-basics",
                title: gettext("Basics"),
                template: () =>
                    profileBasicsTemplate(this.user, settings)
            },
            {
                id: "profile-tab-avatar",
                title: gettext("Profile image"),
                template: () => profileAvatarTemplate(this.user)
            },
            {
                id: "profile-tab-emails",
                title: gettext("Email address"),
                template: () => profileEmailsTemplate(this.user)
            },
            {
                id: "profile-tab-language",
                title: gettext("Language"),
                template: () =>
                    profileLanguageTemplate(this.user, settings)
            },
            {
                id: "profile-tab-editor",
                title: gettext("Editor"),
                template: () => profileEditorTemplate(this.user)
            }
        ]
        if (this.socialaccount_providers.length) {
            tabs.push({
                id: "profile-tab-social",
                title: gettext("Social Account Providers"),
                template: () =>
                    profileSocialAccountsTemplate(
                        this.user,
                        this.socialaccount_providers
                    )
            })
        }
        if (this.pluginTemplates.length) {
            tabs.push({
                id: "profile-tab-extensions",
                title: gettext("Extensions"),
                template: () =>
                    profilePluginTemplate(this.pluginTemplates)
            })
        }
        return tabs
    }

    /**
     * Redraw the tab contents in place after a sub-dialog changed something
     * (avatar, e-mail addresses, …), keeping the dialog open on the tab the
     * user was looking at.
     */
    refreshContent(): void {
        if (!this.dialog || !this.dialogTabs) {
            return
        }
        this.updateUserData()
        this.dom.innerHTML = this.dialogTabs.render()
        const tabsEl = this.dom.querySelector("#profile-tabs") as HTMLElement
        // bind() shows the first tab, and its onShow callback would overwrite
        // activeTab before it can be restored — capture it first, then show it
        // unconditionally (0 is a valid tab index).
        const previousTab = this.activeTab
        this.dialogTabs.bind(tabsEl)
        this.dialogTabs.showTab(previousTab, tabsEl)
        initFloatingLabels(this.dom)
        this.postRenderHandlers.forEach(handler => handler())
    }

    markDirty(): void {
        if (this.dirty || !this.dialog) {
            return
        }
        this.dirty = true
        this.dialog.buttons.forEach(button => {
            if (button.id === "submit-profile") {
                button.disabled = false
            }
        })
        this.dialog.refreshButtons()
    }

    resetDirty(): void {
        this.dirty = false
        if (!this.dialog) {
            return
        }
        this.dialog.buttons.forEach(button => {
            if (button.id === "submit-profile") {
                button.disabled = true
            }
        })
        this.dialog.refreshButtons()
    }

    deleteAccount(): void {
        const dialog = new DeleteUserDialog(this.user.username, this.app)
        dialog.init()
    }

    initTwoFactorSwitch(): void {
        const host = this.dom.querySelector("#two-factor-switch-host")
        if (!host) {
            return
        }
        this.twoFactorSwitch = new BooleanSwitch({
            id: "setup-two-factor",
            label: "",
            checked: this.twoFactorEnabled,
            onChange: (checked: boolean) => {
                if (checked === this.twoFactorEnabled) {
                    return
                }
                // The real enable/disable flows reload the page on success or
                // leave the account state untouched on cancel; tie the switch
                // back to the actual status while the dialog is open.
                this.twoFactorSwitch!.input.checked = this.twoFactorEnabled
                if (checked) {
                    import("../auth/two_factor.js").then(
                        ({twoFactorSetupDialog}) => {
                            twoFactorSetupDialog(this.app)
                        }
                    )
                } else {
                    import("../auth/two_factor.js").then(
                        ({twoFactorDisableDialog}) => {
                            twoFactorDisableDialog(this.app)
                        }
                    )
                }
            }
        })
        host.replaceChildren(this.twoFactorSwitch.element)
    }

    updateTwoFactorStatus(): void {
        import("../auth/two_factor.js").then(({checkTwoFactorStatus}) => {
            checkTwoFactorStatus(this.app).then((enabled: boolean) => {
                const enabledStatus = this.dom.querySelector(
                    "#two-factor-enabled-status"
                ) as HTMLElement
                const disabledStatus = this.dom.querySelector(
                    "#two-factor-disabled-status"
                ) as HTMLElement

                if (enabledStatus) {
                    enabledStatus.style.display = enabled ? "inline" : "none"
                }
                if (disabledStatus) {
                    disabledStatus.style.display = enabled ? "none" : "inline"
                }
                if (this.twoFactorSwitch) {
                    this.twoFactorSwitch.input.checked = enabled
                }
                this.twoFactorEnabled = enabled
            })
        })
    }

    updateE2EEPassphraseStatus(): void {
        import("fwtoolkit/e2ee/passphrase-manager").then(
            ({PassphraseManager}) => {
                PassphraseManager.hasEncryptionKeys().then((hasKeys: boolean) => {
                    const enabledStatus = this.dom.querySelector(
                        "#e2ee-passphrase-enabled-status"
                    ) as HTMLElement
                    const disabledStatus = this.dom.querySelector(
                        "#e2ee-passphrase-disabled-status"
                    ) as HTMLElement
                    const setupBtn = this.dom.querySelector(
                        "#setup-e2ee-passphrase"
                    ) as HTMLElement
                    const changeBtn = this.dom.querySelector(
                        "#change-e2ee-passphrase"
                    ) as HTMLElement
                    const recoverBtn = this.dom.querySelector(
                        "#recover-e2ee-passphrase"
                    ) as HTMLElement

                    if (hasKeys) {
                        enabledStatus.style.display = "inline"
                        disabledStatus.style.display = "none"
                        setupBtn.style.display = "none"
                        changeBtn.style.display = "inline"
                        recoverBtn.style.display = "inline"
                    } else {
                        enabledStatus.style.display = "none"
                        disabledStatus.style.display = "inline"
                        setupBtn.style.display = "inline"
                        changeBtn.style.display = "none"
                        recoverBtn.style.display = "none"
                    }
                })
            }
        )
    }

    async setupE2EEPassphrase(): Promise<void> {
        const {PassphraseManager} = await import(
            "fwtoolkit/e2ee/passphrase-manager"
        )
        const {setupPassphraseDialog} = await import(
            "fwtoolkit/e2ee/passphrase-dialog"
        )

        setupPassphraseDialog(async (passphrase: string) => {
            try {
                const {recoveryKey} =
                    await PassphraseManager.setupEncryption(passphrase)
                const {showRecoveryKeyDialog} = await import(
                    "fwtoolkit/e2ee/passphrase-dialog"
                )
                await showRecoveryKeyDialog(recoveryKey, () => {})
                this.updateE2EEPassphraseStatus()
            } catch (e: any) {
                addAlert(
                    "error",
                    gettext("Failed to set up passphrase: ") + e.message
                )
            }
        })
    }

    async recoverE2EEPassphrase(): Promise<void> {
        const {PassphraseManager} = await import(
            "fwtoolkit/e2ee/passphrase-manager"
        )
        const {recoverWithKeyDialog, showRecoveryKeyDialog} = await import(
            "fwtoolkit/e2ee/passphrase-dialog"
        )

        const recoverResult: any = await new Promise(resolve => {
            recoverWithKeyDialog(resolve)
        })
        if (!recoverResult) {
            return
        }
        try {
            const {newRecoveryKey} =
                await PassphraseManager.recoverWithRecoveryKey(
                    recoverResult.recoveryKey,
                    recoverResult.newPassphrase,
                    recoverResult.accountPassword
                )
            await new Promise<void>(resolve => {
                showRecoveryKeyDialog(newRecoveryKey, resolve)
            })
            this.updateE2EEPassphraseStatus()
        } catch (e: any) {
            addAlert("error", gettext("Recovery failed: ") + e.message)
        }
    }

    async changeE2EEPassphrase(): Promise<void> {
        const {PassphraseManager} = await import(
            "fwtoolkit/e2ee/passphrase-manager"
        )
        const {changePassphraseDialog} = await import(
            "fwtoolkit/e2ee/passphrase-dialog"
        )

        const changeResult: any = await new Promise(resolve => {
            changePassphraseDialog(resolve)
        })
        if (!changeResult) {
            return
        }
        try {
            await PassphraseManager.changePassphrase(
                changeResult.oldPassphrase,
                changeResult.newPassphrase,
                changeResult.accountPassword
            )
            addAlert("success", gettext("Passphrase changed successfully."))
        } catch (e: any) {
            addAlert(
                "error",
                gettext("Failed to change passphrase: ") + e.message
            )
        }
    }

    save(): Promise<void> {
        activateWait()
        const newLang = (
            this.dom.querySelector("#language") as HTMLSelectElement
        ).value
        // The stored language the dialog was rendered with. Comparing against
        // this rather than document.documentElement.lang keeps an untouched
        // "Default language" (empty) selection from looking like a change,
        // which would otherwise reload the page on every save.
        const previousLang = this.user.language || ""
        const inlineReferences = (
            this.dom.querySelector("#inline-references") as HTMLInputElement
        ).checked
        const inlineMath = (
            this.dom.querySelector("#inline-math") as HTMLInputElement
        ).checked
        const grammarCheckContinuous = (
            this.dom.querySelector(
                "#grammar-check-continuous"
            ) as HTMLInputElement
        ).checked
        let languageChange = false
        return this.app.apiConnectors.userProfile
            .save({
                username: (
                    this.dom.querySelector("#username") as HTMLInputElement
                ).value,
                first_name: (
                    this.dom.querySelector("#first_name") as HTMLInputElement
                ).value,
                last_name: (
                    this.dom.querySelector("#last_name") as HTMLInputElement
                ).value,
                language: newLang
            })
            .catch(() => addAlert("error", gettext("Could not save profile data")))
            .then(() =>
                this.app.apiConnectors.userProfile.updatePreferences({
                    inline_references: inlineReferences,
                    inline_math: inlineMath,
                    grammar_check_continuous: grammarCheckContinuous
                })
            )
            .catch(() =>
                addAlert("error", gettext("Could not save preferences"))
            )
            .then(() => {
                deactivateWait()
                return this.app.getConfiguration()
            })
            .then(() => {
                languageChange = newLang !== previousLang
                if (languageChange) {
                    window.location.reload()
                    return
                }
                // Keep the dialog open (mirrors the old stay-on-page
                // behaviour); only the header chrome and dirty state update.
                refreshUserChrome(this.app)
                this.updateUserData()
                this.resetDirty()
                addAlert("info", gettext("Profile saved."))
            })
    }

    updateUserData(): void {
        const configUser = (this.app as any).user as
            | (User & {id?: number})
            | undefined
        if (configUser) {
            this.user = configUser
        }
    }

    close(): void {
        this.dialog?.close()
    }
}
