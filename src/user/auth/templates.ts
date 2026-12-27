import {escapeText, langName, staticUrl} from "fwtoolkit"

import {socialProviderIcon} from "./social_icons.js"
import {trademarkNoticeHtml} from "../../prelogin/templates.js"

export interface AuthWindowOptions {
    language: string
    socialaccount_providers: Array<Record<string, unknown>>
    settings: Record<string, any>
    footerLinks: Array<{text: string; link: string; external?: boolean}>
}

/**
 * The logo of the login/signup card.
 *
 * Operators may replace the default logo with their own branding.
 */
const authLogoTemplate = (settings: Record<string, any>): string => `
    <h1 class="fw-login-logo">
        ${
            settings?.BRANDING_LOGO
                ? `<span class="fw-login-branding-logo"><img src="${staticUrl(settings.BRANDING_LOGO as string)}" alt="Logo" /></span>`
                : `<span class="fw-logo-text"></span><img src="${staticUrl("svg/icon.svg")}" alt="Logo" />`
        }
    </h1>`

/**
 * The social-provider ballot.
 *
 * Only rendered when social login is enabled and at least one provider is
 * configured.
 */
const socialBallotTemplate = ({
    socialaccount_providers,
    settings,
    verb
}: {
    socialaccount_providers: Array<Record<string, unknown>>
    settings: Record<string, any>
    /** The already translated verb, e.g. "Login with". */
    verb: string
}): string => {
    if (!settings?.SOCIALACCOUNT_OPEN || !socialaccount_providers.length) {
        return ""
    }
    return `<div class="socialaccount_ballot fw-login-social">
        <ul class="socialaccount_providers">
            ${socialaccount_providers
                .map(
                    (provider: any) => `<li>
                    <a title="${escapeText(provider.name)}" class="fw-button fw-socialaccount fw-${escapeText(provider.id)}"
                        href="${escapeText(provider.login_url)}">
                            <span class="fab fa-${socialProviderIcon(provider.id)}"></span>
                            ${verb} ${escapeText(provider.name)}
                    </a>
                </li>`
                )
                .join("")}
        </ul>
    </div>`
}

/**
 * The footer of the login/signup card: the language selector on the left and
 * the footer links on the right.
 */
const authFooterTemplate = ({
    language,
    footerLinks,
    settings
}: {
    language: string
    footerLinks: Array<{text: string; link: string; external?: boolean}>
    settings: Record<string, any>
}): string => `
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
        ${trademarkNoticeHtml}
    </div>`

/**
 * The shell of the login/signup card.
 */
const authWindowTemplate = ({
    language,
    settings,
    footerLinks,
    greeting,
    title,
    contents
}: Omit<AuthWindowOptions, "socialaccount_providers"> & {
    greeting: string
    title: string
    contents: string
}): string => `
<div id="fw-wait">
   <i class="fa fa-spinner fa-pulse"></i>
</div>
<div class="fw-login-page-inner">
    <div class="fw-login-window">
        ${authLogoTemplate(settings)}
        <p class="fw-login-greeting">${greeting}</p>
        <h1 class="fw-login-title">${title}</h1>
        <div class="fw-login-card-contents">
            ${contents}
        </div>
    </div>
    ${authFooterTemplate({language, footerLinks, settings})}
</div>`

export const loginWindowTemplate = ({
    language,
    socialaccount_providers,
    settings,
    footerLinks,
    showPasswordLogin,
    showSignup
}: AuthWindowOptions & {
    showPasswordLogin: boolean
    showSignup: boolean
}): string =>
    authWindowTemplate({
        language,
        settings,
        footerLinks,
        greeting: gettext("Hey!"),
        title: gettext("Log in"),
        contents: `${socialBallotTemplate({
            socialaccount_providers,
            settings,
            verb: gettext("Login with")
        })}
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
        }`
    })

/**
 * The signup card.
 *
 * `registrationClosed` renders the "sign up is closed" variant; the same card
 * layout is used, only the contents differ.
 */
export const signupWindowTemplate = ({
    language,
    socialaccount_providers,
    settings,
    footerLinks,
    registrationClosed = false
}: AuthWindowOptions & {
    registrationClosed?: boolean
}): string =>
    authWindowTemplate({
        language,
        settings,
        footerLinks,
        greeting: gettext("Hey!"),
        title: registrationClosed
            ? gettext("Sign Up Closed")
            : gettext("Sign up"),
        contents: registrationClosed
            ? `<p>${gettext("We are sorry, but the sign up is currently closed.")}</p>`
            : `${              socialBallotTemplate({
                  socialaccount_providers,
                  settings,
                  verb: gettext("Sign up with")
              })}
            <form novalidate>
                <ul id="non-field-errors" class="fw-errorlist"></ul>
                <div class="fw-login-fields">
                    <div class="fw-floating-field">
                        <label for="id-username">${gettext("Choose your username")}</label>
                        <input type="text" name="username" placeholder=" " autofocus="autofocus" minlength="1" maxlength="150" required="" id="id-username" autocomplete="username">
                        <ul id="id-username-errors" class="fw-errorlist"></ul>
                    </div>
                    <div class="fw-floating-field">
                        <label for="id-password1">${gettext("Create a password")}</label>
                        <input type="password" name="password1" placeholder=" " required="" id="id-password1" autocomplete="new-password">
                        <ul id="id-password1-errors" class="fw-errorlist"></ul>
                    </div>
                    <div class="fw-floating-field">
                        <label for="id-password2">${gettext("Confirm your password")}</label>
                        <input type="password" name="password2" placeholder=" " required="" id="id-password2" autocomplete="new-password">
                        <ul id="id-password2-errors" class="fw-errorlist"></ul>
                    </div>
                    <div class="fw-floating-field">
                        <label for="id-email">${gettext("E-mail address")}</label>
                        <input type="email" name="email" placeholder=" " required="" id="id-email" autocomplete="email">
                        <ul id="id-email-errors" class="fw-errorlist"></ul>
                    </div>
                </div>
                <div class="fw-login-submit-row">
                    <button class="fw-button fw-green fw-dialog-button-primary" id="signup-submit" type="submit">${gettext("Sign up")}</button>
                </div>
                <div class="fw-login-secondary-links">
                    <a href="/" title="${gettext("Login")}">${gettext("Already have an account? Log in")}</a>
                </div>
            </form>`
    })
