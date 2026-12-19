import {
    Dialog,
    OneTimeCodeField,
    activateWait,
    addAlert,
    deactivateWait,
    escapeText
} from "fwtoolkit"
import QRCode from "qrcode"
import type {
    TwoFactorSetupResponse,
    TwoFactorStatusResponse
} from "../../api/index.js"
import type {FrontendApp} from "../../types.js"
import type {LoginPage} from "./login.js"

const reportCodeError = (
    field: OneTimeCodeField | undefined,
    message: string
): void => {
    addAlert("error", message)
    field?.setError(message)
}

export const twoFactorSetupDialog = (app: FrontendApp): Promise<any> => {
    let secretKey: string | null = null
    let deviceId: string | null = null

    activateWait()
    return app.apiConnectors.auth
        .twoFactorSetup()
        .then((json: TwoFactorSetupResponse): any => {
            deactivateWait()

            if (json.status !== "success") {
                const message =
                    json.message || gettext("Two-factor setup failed.")
                addAlert("error", message)
                return Promise.reject(message)
            }

            secretKey = json.secret_key
            deviceId = json.device_id
            const provisioningUri = json.provisioning_uri

            const qrContainer = document.createElement("div")
            qrContainer.className = "two-factor-qr-container"

            QRCode.toCanvas(
                provisioningUri,
                {
                    width: 200,
                    margin: 2,
                    color: {
                        dark: "#000000",
                        light: "#ffffff"
                    }
                },
                function (
                    error: Error | null | undefined,
                    canvas: HTMLCanvasElement
                ) {
                    if (error) {
                        console.error("QR Code generation error:", error)
                        const message = document.createElement("p")
                        message.style.color = "red"
                        message.textContent = gettext(
                            "Could not generate QR code. Please use the secret key below."
                        )
                        qrContainer.replaceChildren(message)
                    } else {
                        qrContainer.replaceChildren(canvas)
                    }
                }
            )

            let codeField: OneTimeCodeField | undefined
            const dialog = new Dialog({
                id: "two-factor-setup-dialog",
                title: gettext("Set Up Two-Factor Authentication"),
                body: `
                    <p>${gettext("Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)")}</p>
                    <div class="two-factor-qr-wrapper"></div>
                    <p><strong>${gettext("Or enter this code manually:")}</strong></p>
                    <code class="two-factor-secret">${escapeText(secretKey)}</code>
                    <div class="two-factor-verify-section">
                        <div id="two-factor-code-host"></div>
                    </div>
                `,
                buttons: [{type: "cancel"}],
                onClose: () => codeField?.destroy(),
                icon: "shield-alt",
                width: 500
            })

            dialog.open()

            const qrWrapper = dialog.dialogEl.querySelector(
                ".two-factor-qr-wrapper"
            )
            if (qrWrapper) {
                qrWrapper.appendChild(qrContainer)
            }

            codeField = new OneTimeCodeField({
                id: "two-factor-code",
                label: gettext(
                    "Enter the 6-digit code from your authenticator app to verify:"
                ),
                description: "",
                length: 6,
                onComplete: async code => {
                    try {
                        const response =
                            await app.apiConnectors.auth.twoFactorVerify({
                                code,
                                device_id: deviceId
                            })
                        if (response.status === "success") {
                            dialog.close()
                            if (response.recovery_codes?.length) {
                                twoFactorRecoveryCodesDialog(
                                    app,
                                    response.recovery_codes
                                )
                            } else {
                                addAlert("success", response.message)
                                window.location.reload()
                            }
                        } else {
                            reportCodeError(
                                codeField,
                                response.message ||
                                    gettext("Could not verify the code.")
                            )
                        }
                    } catch {
                        reportCodeError(
                            codeField,
                            gettext("Could not verify the code.")
                        )
                    }
                }
            })
            codeField.input.placeholder = "123456"
            dialog.dialogEl
                .querySelector("#two-factor-code-host")!
                .appendChild(codeField.element)
            codeField.input.focus()
        })
}

/**
 * Show the one-time backup codes after 2FA has been enabled. The codes are
 * only shown here; the server stores just their hashes.
 */
export const twoFactorRecoveryCodesDialog = (
    app: FrontendApp,
    codes: string[]
): void => {
    const dialog = new Dialog({
        id: "two-factor-recovery-codes-dialog",
        title: gettext("Recovery codes"),
        body: `
            <p>${gettext("Store these recovery codes somewhere safe. Each can be used once to sign in if you lose your authenticator device.")}</p>
            <ul class="two-factor-recovery-codes">
                ${codes
                    .map(code => `<li><code>${escapeText(code)}</code></li>`)
                    .join("")}
            </ul>
        `,
        buttons: [
            {
                text: gettext("Done"),
                classes: "fw-green fw-dialog-button-primary",
                click: () => {
                    dialog.close()
                    window.location.reload()
                }
            }
        ],
        icon: "key",
        width: 420
    })
    dialog.open()
}

export const twoFactorDisableDialog = (app: FrontendApp): any => {
    let codeField: OneTimeCodeField | undefined
    const dialog = new Dialog({
        id: "two-factor-disable-dialog",
        title: gettext("Disable Two-Factor Authentication"),
        body: `<p>${gettext("Are you sure you want to disable two-factor authentication? This will reduce the security of your account.")}</p>
            <p>${gettext("Confirm with your account password and a code from your authenticator app:")}</p>
            <div class="two-factor-verify-section">
                <label for="two-factor-disable-password">${gettext("Password")}</label>
                <input type="password" id="two-factor-disable-password" class="fw-button fw-large" autocomplete="current-password" data-1p-ignore data-lpignore="true" data-form-type="other" />
            </div>
            <div class="two-factor-verify-section">
                <div id="two-factor-disable-code-host"></div>
            </div>`,
        buttons: [{type: "cancel"}],
        onClose: () => codeField?.destroy(),
        icon: "exclamation-triangle"
    })

    dialog.open()

    codeField = new OneTimeCodeField({
        id: "two-factor-disable-code",
        label: gettext("Authenticator code"),
        description: "",
        length: 6,
        onComplete: async code => {
            const password =
                (
                    dialog.dialogEl.querySelector(
                        "#two-factor-disable-password"
                    ) as HTMLInputElement | null
                )?.value ?? ""
            if (password.length === 0) {
                addAlert("error", gettext("Please enter your password."))
                return
            }

            activateWait()
            try {
                const response = await app.apiConnectors.auth.twoFactorDisable({
                    password,
                    code
                })
                if (response.status === "success") {
                    addAlert("success", response.message)
                    dialog.close()
                    window.location.reload()
                } else {
                    reportCodeError(codeField, response.message)
                }
            } catch (errorResponse: unknown) {
                let message = gettext(
                    "Could not disable two-factor authentication."
                )
                const response = errorResponse as Response | undefined
                if (response && typeof response.json === "function") {
                    try {
                        const json = (await response.json()) as {
                            message?: string
                        }
                        message = json.message || message
                    } catch {
                        // Keep the generic message when the response is not JSON.
                    }
                }
                reportCodeError(codeField, message)
            } finally {
                deactivateWait()
            }
        }
    })
    codeField.input.placeholder = "123456"
    dialog.dialogEl
        .querySelector("#two-factor-disable-code-host")!
        .appendChild(codeField.element)
    ;(
        dialog.dialogEl.querySelector(
            "#two-factor-disable-password"
        ) as HTMLInputElement
    ).focus()

    return dialog
}

export const twoFactorLoginDialog = ({
    login,
    password,
    remember,
    loginPage,
    app
}: {
    login: string
    password: string
    remember: boolean
    loginPage: LoginPage
    app: FrontendApp
}): any => {
    let codeField: OneTimeCodeField | undefined
    const dialog = new Dialog({
        id: "two-factor-login-dialog",
        title: gettext("Two-Factor Authentication"),
        body: `<p>${gettext("Enter the 6-digit code from your authenticator app:")}</p>
            <div id="two-factor-code-host"></div>`,
        onClose: () => codeField?.destroy(),
        icon: "shield-alt",
        width: 500
    })

    dialog.open()

    codeField = new OneTimeCodeField({
        id: "two-factor-code",
        label: gettext("Enter the 6-digit code from your authenticator app:"),
        description: "",
        length: 6,
        onComplete: async twofactor => {
            activateWait()
            try {
                const response = await app.apiConnectors.auth.twoFactorLogin({
                    login,
                    password,
                    remember,
                    twofactor
                })
                dialog.close()
                loginPage.afterLogin(response)
            } catch {
                reportCodeError(
                    codeField,
                    gettext("Could not verify the code.")
                )
            } finally {
                deactivateWait()
            }
        }
    })
    codeField.input.placeholder = "123456"
    dialog.dialogEl
        .querySelector("#two-factor-code-host")!
        .appendChild(codeField.element)
    codeField.input.focus()
    return dialog
}

export const checkTwoFactorStatus = (app: FrontendApp): Promise<boolean> => {
    return app.apiConnectors.auth
        .twoFactorStatus()
        .then((json: TwoFactorStatusResponse) => {
            if (json.status === "success") {
                return json.enabled
            }
            return false
        })
        .catch(() => false)
}
