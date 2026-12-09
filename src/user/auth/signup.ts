import {
    ensureCSS,
    escapeText,
    initFloatingLabels,
    setDocTitle,
    staticUrl
} from "fwtoolkit"
import {FeedbackTab} from "../../feedback/index.js"
import {PreloginPage, type PreloginApp} from "../../prelogin/index.js"

import {signupWindowTemplate} from "./templates.js"

// Design 5: the signup page is a small centered card, like the login page.
// The pre-login chrome (header, footer) is replaced by the card.
export class Signup extends PreloginPage {
    socialaccount_providers: Array<Record<string, unknown>>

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
        this.title = gettext("Signup")
    }

    render(): void {
        this.dom = document.createElement("body")
        this.dom.classList.add("fw-login-page")
        this.dom.classList.add("fw-scrollable")
        this.dom.innerHTML = signupWindowTemplate({
            language: this.language,
            socialaccount_providers: this.socialaccount_providers,
            settings: (this.app.settings || {}) as Record<string, any>,
            footerLinks: this.footerLinks,
            registrationClosed: !this.app.settings?.REGISTRATION_OPEN
        })
        document.body = this.dom
        initFloatingLabels(this.dom)
        ensureCSS([staticUrl("css/login.css")])
        setDocTitle(this.title, this.app as {name: string})
        new FeedbackTab(this.app).init()
    }

    bind(): void {
        super.bind()

        const socialButtons = document.body.querySelectorAll(
            ".fw-button.fw-socialaccount"
        )
        let btnWidth = 1

        socialButtons.forEach((button: Element) => {
            const theWidth = (button as HTMLElement).clientWidth
            if (btnWidth < theWidth) {
                btnWidth = theWidth
            }
        })
        btnWidth += 15
        socialButtons.forEach(
            button =>
                ((button as HTMLElement).style.width = `${btnWidth}px`)
        )

        const signupSubmit = document.querySelector("#signup-submit")

        if (!this.app.settings?.REGISTRATION_OPEN || !signupSubmit) {
            return
        }

        signupSubmit.addEventListener("click", (event: Event) => {
            event.preventDefault()

            const nonFieldErrors = document.querySelector("#non-field-errors")
            const idUsername = document.querySelector("#id-username") as HTMLInputElement
            const idUsernameErrors = document.querySelector("#id-username-errors")
            const idPassword1 = document.querySelector("#id-password1") as HTMLInputElement
            const idPassword1Errors = document.querySelector("#id-password1-errors")
            const idPassword2 = document.querySelector("#id-password2") as HTMLInputElement
            const idPassword2Errors = document.querySelector("#id-password2-errors")
            const idEmail = document.querySelector("#id-email") as HTMLInputElement
            const idEmailErrors = document.querySelector("#id-email-errors")
            const fwContents = document.querySelector(".fw-login-card-contents")

            if (
                !nonFieldErrors ||
                !idUsername ||
                !idUsernameErrors ||
                !idPassword1 ||
                !idPassword1Errors ||
                !idPassword2 ||
                !idPassword2Errors ||
                !idEmail ||
                !idEmailErrors ||
                !fwContents
            ) {
                return
            }

            nonFieldErrors.innerHTML = ""
            idUsernameErrors.innerHTML = ""
            idPassword1Errors.innerHTML = ""
            idPassword2Errors.innerHTML = ""
            idEmailErrors.innerHTML = ""

            const username = idUsername.value
            const password1 = idPassword1.value
            const password2 = idPassword2.value
            const email = idEmail.value
            let errors = false
            if (!username.length) {
                idUsernameErrors.innerHTML = `<li>${gettext("This field is required.")}</li>`
                errors = true
            }
            if (!password1.length) {
                idPassword1Errors.innerHTML = `<li>${gettext("This field is required.")}</li>`
                errors = true
            }
            if (!password2.length) {
                idPassword2Errors.innerHTML = `<li>${gettext("This field is required.")}</li>`
                errors = true
            }
            if (password1 !== password2) {
                idPassword2Errors.innerHTML = `<li>${gettext("You must type the same password each time.")}</li>`
                errors = true
            }
            if (!idEmail.checkValidity()) {
                idEmailErrors.innerHTML = `<li>${gettext("This is not a valid email.")}</li>`
                errors = true
            } else if (!email.length) {
                idEmailErrors.innerHTML = `<li>${gettext("This field is required.")}</li>`
                errors = true
            }
            if (errors) {
                return
            }
            const sendData: Record<string, unknown> = {username, password1, password2, email}
            if (this.app.inviteKey) {
                sendData["invite_key"] = this.app.inviteKey
            }
            this.app.apiConnectors.auth.signup(sendData)
                .then(({requiresEmailConfirmation}) => {
                    if (requiresEmailConfirmation) {
                        fwContents.innerHTML = `<h1 class="fw-login-title">${gettext("Verify Your E-mail Address")}</h1>
                        <p>
                            ${interpolate(
                                gettext(
                                    'We have sent an e-mail to <a href="mailto:%(email)s">%(email)s</a> for verification. Follow the link provided to finalize the signup process.'
                                ),
                                {email},
                                true
                            )}
                            <br />
                            ${gettext(
                                "Please contact us if you do not receive it within a few minutes."
                            )}
                        </p>`
                    } else {
                        window.history.pushState({}, "", "/")
                        this.app.init()
                    }
                })
                .catch((response: any) =>
                    response.json().then((json: any) => {
                        json.form.errors.forEach(
                            (error: string) =>
                                (nonFieldErrors.innerHTML += `<li>${escapeText(error)}</li>`)
                        )
                        json.form.fields.username.errors.forEach(
                            (error: string) =>
                                (idUsernameErrors.innerHTML += `<li>${escapeText(error)}</li>`)
                        )
                        json.form.fields.password1.errors.forEach(
                            (error: string) =>
                                (idPassword1Errors.innerHTML += `<li>${escapeText(error)}</li>`)
                        )
                        json.form.fields.password2.errors.forEach(
                            (error: string) =>
                                (idPassword2Errors.innerHTML += `<li>${escapeText(error)}</li>`)
                        )
                        json.form.fields.email.errors.forEach(
                            (error: string) =>
                                (idEmailErrors.innerHTML += `<li>${escapeText(error)}</li>`)
                        )
                    })
                )
        })
    }
}
