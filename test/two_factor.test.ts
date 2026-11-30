import {beforeEach, describe, expect, jest, test} from "@jest/globals"

const fields: MockOneTimeCodeField[] = []
const alerts: Array<{type: string; message: string}> = []

class MockOneTimeCodeField {
    options: Record<string, any>
    element = document.createElement("div")
    input: HTMLInputElement
    error = ""
    destroyed = false

    constructor(options: Record<string, any>) {
        this.options = options
        this.input = document.createElement("input")
        this.input.id = options.id
        this.element.appendChild(this.input)
        fields.push(this)
    }

    setError(message: string): void {
        this.error = message
    }

    destroy(): void {
        this.destroyed = true
        this.element.remove()
    }
}

class MockDialog {
    options: Record<string, any>
    dialogEl: HTMLElement

    constructor(options: Record<string, any>) {
        this.options = options
        this.dialogEl = document.createElement("div")
        this.dialogEl.innerHTML = options.body
    }

    open(): void {
        document.body.appendChild(this.dialogEl)
    }

    close(): void {
        this.dialogEl.remove()
        this.options.onClose?.()
    }
}

jest.unstable_mockModule("fwtoolkit", () => ({
    Dialog: MockDialog,
    OneTimeCodeField: MockOneTimeCodeField,
    activateWait: jest.fn(),
    deactivateWait: jest.fn(),
    addAlert: (type: string, message: string) => {
        alerts.push({type, message})
    },
    escapeText: (text: string) =>
        text
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
}))

jest.unstable_mockModule("qrcode", () => ({
    default: {toCanvas: jest.fn()}
}))

const {twoFactorDisableDialog, twoFactorLoginDialog, twoFactorSetupDialog} =
    await import("../src/user/auth/two_factor.js")

const createApp = () => ({
    apiConnectors: {
        auth: {
            twoFactorSetup: jest.fn(async () => ({
                status: "success",
                secret_key: "SECRET",
                device_id: "device",
                provisioning_uri: "otpauth://test"
            })),
            twoFactorVerify: jest.fn(async () => ({
                status: "error",
                message: "Invalid code"
            })),
            twoFactorDisable: jest.fn(async () => ({
                status: "error",
                message: "Invalid password"
            })),
            twoFactorLogin: jest.fn(async () => ({status: "success"}))
        }
    }
})

beforeEach(() => {
    document.body.replaceChildren()
    fields.length = 0
    alerts.length = 0
    ;(globalThis as Record<string, unknown>).gettext = (text: string) => text
})

describe("two-factor dialogs", () => {
    test("setup mounts the field and keeps the verification payload", async () => {
        const app = createApp()
        await twoFactorSetupDialog(app as any)

        expect(fields).toHaveLength(1)
        expect(fields[0].input.id).toBe("two-factor-code")
        expect(document.activeElement).toBe(fields[0].input)
        await fields[0].options.onComplete("123456")

        expect(app.apiConnectors.auth.twoFactorVerify).toHaveBeenCalledWith({
            code: "123456",
            device_id: "device"
        })
        expect(fields[0].error).toBe("Invalid code")
        expect(alerts).toContainEqual({type: "error", message: "Invalid code"})
    })

    test("setup renders the returned secret as text", async () => {
        const app = createApp()
        app.apiConnectors.auth.twoFactorSetup.mockResolvedValue({
            status: "success",
            secret_key: "<img src=x onerror=alert(1)>",
            device_id: "device",
            provisioning_uri: "otpauth://test"
        })

        await twoFactorSetupDialog(app as any)

        const secret = document.querySelector(".two-factor-secret")
        expect(secret?.textContent).toBe("<img src=x onerror=alert(1)>")
        expect(document.querySelector(".two-factor-secret img")).toBeNull()
    })

    test("disable requires a password and submits it with the code", async () => {
        const app = createApp()
        const dialog = twoFactorDisableDialog(app as any)
        const field = fields[0]
        const password = dialog.dialogEl.querySelector(
            "#two-factor-disable-password"
        ) as HTMLInputElement

        await field.options.onComplete("123456")
        expect(app.apiConnectors.auth.twoFactorDisable).not.toHaveBeenCalled()
        expect(alerts).toContainEqual({
            type: "error",
            message: "Please enter your password."
        })

        password.value = "secret"
        await field.options.onComplete("654321")
        expect(app.apiConnectors.auth.twoFactorDisable).toHaveBeenCalledWith({
            password: "secret",
            code: "654321"
        })
        expect(field.error).toBe("Invalid password")
        dialog.close()
        expect(field.destroyed).toBe(true)
    })

    test("login submits the original credentials and closes on success", async () => {
        const app = createApp()
        const afterLogin = jest.fn()
        const dialog = twoFactorLoginDialog({
            login: "reader",
            password: "secret",
            remember: true,
            loginPage: {afterLogin} as any,
            app: app as any
        })
        const field = fields[0]

        expect(document.activeElement).toBe(field.input)
        await field.options.onComplete("112233")
        expect(app.apiConnectors.auth.twoFactorLogin).toHaveBeenCalledWith({
            login: "reader",
            password: "secret",
            remember: true,
            twofactor: "112233"
        })
        expect(afterLogin).toHaveBeenCalledWith({status: "success"})
        expect(field.destroyed).toBe(true)
        expect(dialog.dialogEl.isConnected).toBe(false)
    })
})
