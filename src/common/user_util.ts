import {avatarTemplate, escapeText} from "fwtoolkit"
import type {Email, FrontendApp} from "../types.js"

/** Pick the primary email address from a list of email objects.
 *  Falls back to the first address if no primary is marked.
 */
export const filterPrimaryEmail = (emails: Email[]): string => {
    const primaryEmails = emails.filter(email => email.primary)
    if (!primaryEmails.length) {
        if (emails.length) {
            return emails[0].address
        } else {
            return ""
        }
    }
    return primaryEmails[0].address
}

/**
 * Refresh the header user area (avatar button and the preferences pulldown's
 * avatar card) in place after profile/avatar changes. This avoids a full page
 * re-render, which would tear down any dialog (e.g. the profile dialog) open
 * over the page.
 */
export const refreshUserChrome = (app: FrontendApp): void => {
    const user = app.user
    if (!user) {
        return
    }
    const preferencesBtn = document.getElementById("preferences-btn")
    if (preferencesBtn) {
        preferencesBtn.innerHTML = avatarTemplate({user})
    }
    const avatarCard = document.querySelector(".fw-avatar-card")
    if (avatarCard) {
        avatarCard.innerHTML =
            `<span class='fw-avatar-card-avatar'>${avatarTemplate({user})}</span>` +
            `<span class='fw-avatar-card-name'>${escapeText(user.username)}` +
            `<span class='fw-avatar-card-email'>${escapeText(filterPrimaryEmail(user.emails))}</span></span>`
    }
}
