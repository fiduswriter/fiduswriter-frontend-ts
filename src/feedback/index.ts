import {ensureCSS} from "fwtoolkit"

import type {FrontendApp} from "../types.js"

// Creates the feedback tab. The tab is meant for user feedback to the developers while FW is still in
// a somewhat early stage. It is included in a way so it's easy to remove from all the templates.
// This is also where browser sniffing happens to prevent still unsupported browsers from logging in.

export class FeedbackTab {
    previousActiveElement: HTMLElement | null
    app: FrontendApp

    constructor(app: FrontendApp) {
        this.previousActiveElement = null
        this.app = app
    }

    init(): void {
        this.render()
        this.bind()
    }

    render(): void {
        document.body.insertAdjacentHTML(
            "beforeend",
            `<div class="feedback-panel" role="dialog" aria-modal="true" aria-labelledby="feedback-title">
              <div id="feedback-wrapper">
                <div id="feedback-title"><i class="feedback-title-icon" aria-hidden="true"></i>${gettext("Tech support")}</div>
                <p>${gettext("Did you encounter an error or bug?")}<br>
                    ${gettext("Give a brief description of what has happened.")}</p>
                <div id="feedback-form">
                  <form>
                    <textarea id="fw-message" name="message" rows="10" cols="30"
                        placeholder="${gettext("Describe briefly what happened.")}"></textarea>
                    <div class="feedback-buttons">
                      <input type="button" value='${gettext("Cancel")}' id="feedback-cancel" class="fw-button fw-light" />
                      <input type="button" value='${gettext("Submit")}' id="feedbackbutton" class="fw-button" />
                    </div>
                  </form>
                </div>
                <div id="response-message">
                  ${gettext("Thank you for your report!")}
                </div>
                <button id="close-feedback" aria-label="${gettext("Close technical support")}"><i class="fa fa-times-circle"></i></button>
              </div>
            </div>`
        )

        // Design 5: on overview pages the feedback opener is a blue circle
        // button in the header, left of the user preferences. The login page
        // has no header, so the circle is placed fixed in the top right corner.
        const userPreferences = document.querySelector(
            ".fw-header:not(.prelogin) #user-preferences"
        )
        const loginPage = document.querySelector(".fw-login-page")

        if (userPreferences) {
            userPreferences.insertAdjacentHTML(
                "beforebegin",
                `<button type="button" class="feedback-btn feedback-open" aria-label="${gettext("Technical support")}" title="${gettext("Technical support")}"></button>`
            )
        } else if (loginPage) {
            loginPage.insertAdjacentHTML(
                "beforeend",
                `<button type="button" class="feedback-btn feedback-open" aria-label="${gettext("Technical support")}" title="${gettext("Technical support")}"></button>`
            )
        } else {
            let headerNavWrapper = document.querySelector(
                "#footer-menu.prelogin .fw-container"
            )

            if (null === headerNavWrapper) {
                headerNavWrapper = document.querySelector(
                    ".fw-header .fw-container"
                )
            }

            if (null === headerNavWrapper) {
                headerNavWrapper = document.querySelector("#headerbar")
            }

            if (null === headerNavWrapper) {
                headerNavWrapper = document.body
            }

            headerNavWrapper.insertAdjacentHTML(
                "beforeend",
                `<a class="feedback-tab feedback-open" aria-label="${gettext("Technical support")}" href="#"></a>`
            )
        }
        ensureCSS(staticUrl("css/feedback.css"))
    }

    bind(): void {
        ;(document.querySelector(".feedback-open") as HTMLElement).addEventListener(
            "click",
            event => {
                event.preventDefault()
                this.openFeedbackPanel()
            }
        )

        ;(
            document.querySelector("#close-feedback") as HTMLElement
        ).addEventListener("click", event => {
            event.preventDefault()
            this.closeFeedbackPanel()
        })

        ;(
            document.querySelector("#feedback-cancel") as HTMLElement
        ).addEventListener("click", event => {
            event.preventDefault()
            this.closeFeedbackPanel()
        })

        ;(
            document.querySelector("#feedbackbutton") as HTMLElement
        ).addEventListener("click", () => this.sendFeedback())
    }

    openFeedbackPanel(): void {
        this.previousActiveElement = document.activeElement as HTMLElement | null
        const panelEl = document.querySelector(".feedback-panel") as HTMLElement
        panelEl.style.display = "block"
        ;(
            document.querySelector("textarea#fw-message") as HTMLTextAreaElement
        ).focus()
        panelEl.addEventListener("keydown", this.handleKeyDown)
    }

    sendFeedback(): void {
        const messageEl = document.querySelector(
                "textarea#fw-message"
            ) as HTMLTextAreaElement,
            closeFeedbackEl = document.querySelector(
                "#close-feedback"
            ) as HTMLElement,
            feedbackFormEl = document.querySelector(
                "#feedback-form"
            ) as HTMLElement,
            responseEl = document.querySelector(
                "#response-message"
            ) as HTMLElement
        if (!messageEl.value.length) {
            return
        }

        closeFeedbackEl.style.display = "none"
        feedbackFormEl.style.visibility = "hidden"

        this.app.apiConnectors.feedback
            .send({message: messageEl.value})
            .then(() => {
                messageEl.value = ""
                closeFeedbackEl.style.display = "block"
                responseEl.style.display = "block"
            })
            .catch((_error: Error) => {
                messageEl.value = ""
                closeFeedbackEl.style.display = "block"
            })
    }

    handleKeyDown(event: KeyboardEvent): void {
        // Trap Tab key within the feedback panel.
        const FOCUSABLE_SELECTORS = "button, textarea"
        if (event.key !== "Tab") {
            return
        }
        const focusableEls = Array.from(
            (document.querySelector(".feedback-panel") as HTMLElement).querySelectorAll(
                FOCUSABLE_SELECTORS
            )
        )
            // Filter only visible elements
            .filter(el => (el as HTMLElement).offsetParent !== null)

        if (focusableEls.length === 0) {
            return
        }
        const firstEl = focusableEls[0] as HTMLElement
        const lastEl = focusableEls[focusableEls.length - 1] as HTMLElement

        if (event.shiftKey) {
            // If Shift+Tab and the first element is active, move focus to the last element.
            if (document.activeElement === firstEl) {
                event.preventDefault()
                lastEl.focus()
            }
        } else {
            // Tab: if focus is on the last element, cycle back to first.
            if (document.activeElement === lastEl) {
                event.preventDefault()
                firstEl.focus()
            }
        }
    }

    closeFeedbackPanel(): void {
        const panelEl = document.querySelector(".feedback-panel") as HTMLElement
        panelEl.style.display = "none"
        ;(
            document.querySelector("#feedback-form") as HTMLElement
        ).style.visibility = "visible"
        ;(
            document.querySelector("#response-message") as HTMLElement
        ).style.display = "none"

        // Remove the keydown event listener that was added for focus trapping.
        panelEl.removeEventListener("keydown", this.handleKeyDown)

        // Restore focus to the previously active element, if any.
        if (
            this.previousActiveElement &&
            typeof this.previousActiveElement.focus === "function"
        ) {
            this.previousActiveElement.focus()
        }
    }
}
