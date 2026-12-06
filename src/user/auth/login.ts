import {
    OneTimeCodeField,
    activateWait,
    addAlert,
    deactivateWait,
    ensureCSS,
    escapeText,
    initFloatingLabels,
    langName,
    setDocTitle,
    staticUrl
} from "fwtoolkit"
import {FeedbackTab} from "../../feedback/index.js"
import {PreloginPage, type PreloginApp} from "../../prelogin/index.js"
import {socialProviderIcon} from "./social_icons.js"

interface LoginWindowOptions {
    language: string
    socialaccount_providers: Array<Record<string, unknown>>
    settings: Record<string, any>
    footerLinks: Array<{text: string; link: string; external?: boolean}>
    showPasswordLogin: boolean
    showSignup: boolean
}

// Design 5: the login page is a small centered window (card) instead of the
// full pre-login chrome. GDPR: the user has to enter the full username and
// password (no semi-logged-in account chooser) and the 2FA code when their
// account requires it.
const loginWindowTemplate = ({
    language,
    socialaccount_providers,
    settings,
    footerLinks,
    showPasswordLogin,
    showSignup
}: LoginWindowOptions): string => `
<div id="fw-wait">
   <i class="fa fa-spinner fa-pulse"></i>
</div>
<div class="fw-login-page-inner">
    <div class="fw-login-window">
        <h1 class="fw-login-logo">
            ${
                settings?.BRANDING_LOGO
                    ? `<span class="fw-login-branding-logo"><img src="${staticUrl(settings.BRANDING_LOGO as string)}" alt="Logo" /></span>`
                    : `<span class="fw-logo-text"></span><img src="${staticUrl("svg/icon.svg")}" alt="Logo" />`
            }
        </h1>
        <p class="fw-login-greeting">${gettext("Hey!")}</p>
        <h1 class="fw-login-title">${gettext("Log in")}</h1>
        <div class="fw-login-card-contents">
        ${
            settings?.SOCIALACCOUNT_OPEN && socialaccount_providers.length
                ? `<div class="socialaccount_ballot fw-login-social">
                    <ul class="socialaccount_providers">
                        ${socialaccount_providers
                            .map(
                                (provider: any) => `<li>
                                <a title="${escapeText(provider.name)}" class="fw-button fw-socialaccount fw-${escapeText(provider.id)}"
                                    href="${escapeText(provider.login_url)}">
                                        <span class="fab fa-${socialProviderIcon(provider.id)}"></span>
                                            ${gettext("Login with")} ${escapeText(provider.name)}
                                </a>
                            </li>`
                            )
                            .join("")}
                    </ul>
                </div>`
                : ""
        }
        ${
            showPasswordLogin
                ? `<form novalidate>
                    <ul id="non-field-errors" class="fw-errorlist"></ul>
                    <div class="fw-login-fields">
                        <div class="fw-floating-field">
                            <label for="id-login">${gettext("Username")}</label>
                            <input type="text" name="login" placeholder=" " required="" id="id-login" autocomplete="username" autofocus="autofocus">
                            <ul id="id-login-errors" class="fw-errorlist"></ul>
                        </div>
                        <div class="fw-floating-field">
                            <label for="id-password">${gettext("Password")}</label>
                            <input type="password" name="password" placeholder=" " required="" id="id-password" autocomplete="current-password">
                            <ul id="id-password-errors" class="fw-errorlist"></ul>
                        </div>
                        <div class="fw-login-password-extras">
                            <label for="id-show-password">
                                <input type="checkbox" id="id-show-password" name="show-password">
                                ${gettext("Show password")}
                            </label>
                            <label for="id-remember">
                                <input type="checkbox" id="id-remember" name="remember">
                                ${gettext("Remember me")}
                            </label>
                        </div>
                        <div class="fw-login-2fa-host" id="fw-login-2fa-host" hidden></div>
                    </div>
                    <div class="fw-login-submit-row">
                        <button class="fw-button fw-green fw-dialog-button-primary" type="submit" id="login-submit">${gettext("Continue")}</button>
                    </div>
                    <div class="fw-login-secondary-links">
                        <a id="lost-passwd" href="/account/password-reset/">${gettext("Forgot Password?")}</a>
                        ${
                            showSignup
                                ? `<a id="fw-login-signup" href="/account/sign-up/">${gettext("New here? Sign up")}</a>`
                                : ""
                        }
                    </div>
                </form>`
                : ""
        }
        </div>
    </div>
    <div class="fw-login-footer">
        <select id="lang-selection" aria-label="${gettext("Select language")}">
            ${((settings?.LANGUAGES as Array<[string, string]>) || [])
                .map(
                    ([code, _name]) =>
                        `<option value="${code}" ${language === code ? "selected" : ""}>${langName(code)}</option>`
                )
                .join("")}
        </select>
        <ul class="fw-footer-links">
            ${footerLinks
                .map(
                    fLink =>
                        `<li><a href="${fLink.link}" target="_blank"${fLink.external ? ' rel="noreferrer"' : ""}>${fLink.text}</a></li>`
                )
                .join("")}
        </ul>
    </div>
</div>`

export class LoginPage extends PreloginPage {
    socialaccount_providers: Array<Record<string, unknown>>
    twoFactorField: OneTimeCodeField | undefined
    pendingCredentials: {login: string; password: string; remember: boolean} | null

    constructor({
        app,
        language,
        socialaccount_providers
    }: {
        app: PreloginApp
        language: string
        socialaccount_providers: Array<Record<string, unknown>>
    }) {
        super({app, language})
        this.socialaccount_providers = socialaccount_providers
        this.title = gettext("Login")
        this.pluginLoaders = []
        this.twoFactorField = undefined
        this.pendingCredentials = null
        this.headerLinks = []
    }

    render(): void {
        this.dom = document.createElement("body")
        this.dom.classList.add("fw-login-page")
        this.dom.classList.add("fw-scrollable")
        this.dom.innerHTML = loginWindowTemplate({
            language: this.language,
            socialaccount_providers: this.socialaccount_providers,
            settings: (this.app.settings || {}) as Record<string, any>,
            footerLinks: this.footerLinks,
            showPasswordLogin: Boolean(this.app.settings?.PASSWORD_LOGIN),
            showSignup: Boolean(
                this.app.settings?.REGISTRATION_OPEN &&
                    this.app.settings?.PASSWORD_LOGIN
            )
        })
        document.body = this.dom
        initFloatingLabels(this.dom)
        ensureCSS([
            staticUrl("css/login.css"),
            staticUrl("css/two_factor.css")
        ])
        setDocTitle(this.title, this.app as {name: string})
        new FeedbackTab(this.app).init()
    }

    bind(): void {
        super.bind()

        const showPassword = document.querySelector(
            "#id-show-password"
        ) as HTMLInputElement | null
        const passwordInput = document.querySelector(
            "#id-password"
        ) as HTMLInputElement | null
        if (showPassword && passwordInput) {
            showPassword.addEventListener("change", () => {
                passwordInput.type = showPassword.checked
                    ? "text"
                    : "password"
            })
        }

        const loginSubmit = document.querySelector(
            "#login-submit"
        ) as HTMLButtonElement | null
        if (!loginSubmit) {
            return
        }

        const form = loginSubmit.closest("form")
        if (form) {
            form.addEventListener("submit", (event: Event) => {
                event.preventDefault()
                this.submitLogin()
            })
        } else {
            // No surrounding <form>: submit directly from the button click.
            loginSubmit.addEventListener("click", (event: Event) => {
                event.preventDefault()
                this.submitLogin()
            })
        }
    }

    submitLogin(): void {
        const nonFieldErrors = document.querySelector("#non-field-errors")
        const idLogin = document.querySelector("#id-login") as HTMLInputElement
        const idLoginErrors = document.querySelector("#id-login-errors")
        const idPassword = document.querySelector(
            "#id-password"
        ) as HTMLInputElement
        const idPasswordErrors = document.querySelector("#id-password-errors")
        const idRemember = document.querySelector(
            "#id-remember"
        ) as HTMLInputElement

        if (
            !idLogin ||
            !idLoginErrors ||
            !idPassword ||
            !idPasswordErrors ||
            !idRemember
        ) {
            return
        }

        nonFieldErrors!.innerHTML = ""
        idLoginErrors.innerHTML = ""
        idPasswordErrors.innerHTML = ""

        const login = idLogin.value
        const password = idPassword.value
        const remember = idRemember.checked
        let errors = false
        if (!login.length) {
            idLoginErrors.innerHTML = `<li>${gettext("This field is required.")}</li>`
            errors = true
        }
        if (!password.length) {
            idPasswordErrors.innerHTML = `<li>${gettext("This field is required.")}</li>`
            errors = true
        }
        if (errors) {
            return
        }

        activateWait()
        this.app.apiConnectors.auth
            .login({login, password, remember})
            .catch((response: any) => {
                if (!(response instanceof Response) || response.status !== 400) {
                    return Promise.reject(response)
                }
                return response.json().then((json: any) => {
                    const needCode =
                        json.form.fields.twofactor.errors.includes("required")
                    if (
                        needCode &&
                        !json.form.errors.length &&
                        !json.form.fields.login.errors.length &&
                        !json.form.fields.password.errors.length
                    ) {
                        this.revealTwoFactorField({login, password, remember})
                    } else {
                        json.form.errors.forEach(
                            (error: string) =>
                                (nonFieldErrors!.innerHTML += `<li>${escapeText(error)}</li>`)
                        )
                        json.form.fields.login.errors.forEach(
                            (error: string) =>
                                (idLoginErrors.innerHTML += `<li>${escapeText(error)}</li>`)
                        )
                        json.form.fields.password.errors.forEach(
                            (error: string) =>
                                (idPasswordErrors.innerHTML += `<li>${escapeText(error)}</li>`)
                        )
                    }

                    return {json, status: response.status}
                })
            })
            .then((result: any) => {
                if (!result) {
                    return
                }
                const {json, status, requiresEmailConfirmation} = result
                if (status === 400) {
                    return
                }
                this.afterLogin(json, requiresEmailConfirmation)
            })
            .catch(() => {
                addNonFieldError(gettext("Could not log in."))
            })
            .then(() => deactivateWait())
    }

    revealTwoFactorField({
        login,
        password,
        remember
    }: {
        login: string
        password: string
        remember: boolean
    }): void {
        if (this.twoFactorField) {
            this.twoFactorField.input.focus()
            return
        }
        const host = document.querySelector("#fw-login-2fa-host") as HTMLElement
        if (!host) {
            return
        }
        this.pendingCredentials = {login, password, remember}
        host.hidden = false
        this.twoFactorField = new OneTimeCodeField({
            id: "two-factor-code",
            label: gettext("Enter the 6-digit code from your authenticator app:"),
            description: "",
            length: 6,
            onComplete: async twofactor => {
                await this.submitTwoFactorCode(twofactor)
            }
        })
        this.twoFactorField.input.placeholder = "123456"
        host.replaceChildren(this.twoFactorField.element)
        this.twoFactorField.input.focus()
    }

    async submitTwoFactorCode(twofactor: string): Promise<void> {
        if (!this.pendingCredentials) {
            return
        }
        const {login, password, remember} = this.pendingCredentials
        activateWait()
        try {
            const response =
                await this.app.apiConnectors.auth.twoFactorLogin({
                    login,
                    password,
                    remember,
                    twofactor
                })
            this.pendingCredentials = null
            this.afterLogin(response)
        } catch {
            this.twoFactorField?.setError(gettext("Could not verify the code."))
            addAlert("error", gettext("Could not verify the code."))
        } finally {
            deactivateWait()
        }
    }

    afterLogin(json: any, requiresEmailConfirmation?: boolean): void {
        const currentLang = document.documentElement.lang
        if (requiresEmailConfirmation) {
            const contentsEl = document.querySelector(
                ".fw-login-card-contents"
            )
            if (contentsEl) {
                contentsEl.innerHTML = `<div class="fw-login-left">
                    <h1 class="fw-login-title">${gettext("Verify Your E-mail Address")}</h1>
                    <p>
                        ${gettext("We have sent an e-mail to your email address for verification. Follow the link provided to finalize the signup process.")}
                        <br />
                        ${gettext("Please contact us if you do not receive it within a few minutes.")}
                    </p>
                </div>`
            }
            return
        }
        if (json.html && json.html.length > 0) {
            const htmlValues = JSON.parse(json.html)
            if (
                htmlValues.user?.language &&
                htmlValues.user?.language !== currentLang
            ) {
                window.location.reload()
            } else {
                this.app.init()
            }
        } else {
            this.app.init()
        }
    }
}

const addNonFieldError = (message: string): void => {
    const nonFieldErrors = document.querySelector("#non-field-errors")
    if (nonFieldErrors) {
        nonFieldErrors.innerHTML += `<li>${escapeText(message)}</li>`
    }
}
