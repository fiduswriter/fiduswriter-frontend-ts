import {describe, expect, test} from "@jest/globals"
import {readFileSync} from "fs"
import {dirname, join} from "path"
import {fileURLToPath} from "url"

import {basePreloginTemplate} from "../src/prelogin/templates.js"
import {loginWindowTemplate} from "../src/user/auth/templates.js"

const pkgDir = join(dirname(fileURLToPath(import.meta.url)), "..")

describe("prelogin trademark attribution", () => {
    test("footer shows the registered trademark notice without calling gettext on it", () => {
        const seenGettext: string[] = []
        const prevGettext = (globalThis as Record<string, unknown>).gettext
        const prevStaticUrl = (globalThis as Record<string, unknown>).staticUrl
        ;(globalThis as Record<string, unknown>).gettext = (s: string) => {
            seenGettext.push(s)
            return s
        }
        ;(globalThis as Record<string, unknown>).staticUrl = (u: string) =>
            `/static/${u}`
        try {
            const html = basePreloginTemplate({
                contents: "<p>Body</p>",
                language: "en",
                footerLinks: [{text: "Terms", link: "/pages/terms/"}]
            })
            expect(html).toContain(
                '<div class="fw-trademark-notice">Fidus Writer<sup>®</sup> is a registered trademark.</div>'
            )
            const div = document.createElement("div")
            div.innerHTML = html
            const notice = div.querySelector(
                "#footer-menu .fw-trademark-notice"
            )
            expect(notice).not.toBeNull()
            expect(notice!.textContent).toBe(
                "Fidus Writer® is a registered trademark."
            )
            expect(
                seenGettext.some(m => m.includes("registered trademark"))
            ).toBe(false)
        } finally {
            ;(globalThis as Record<string, unknown>).gettext = prevGettext
            ;(globalThis as Record<string, unknown>).staticUrl = prevStaticUrl
        }
    })

    test("login footer also renders the trademark notice (used on /)", () => {
        const prevGettext = (globalThis as Record<string, unknown>).gettext
        ;(globalThis as Record<string, unknown>).gettext = (s: string) => s
        try {
            const html = loginWindowTemplate({
                language: "en",
                settings: {},
                socialaccount_providers: [],
                footerLinks: [],
                showPasswordLogin: true,
                showSignup: true
            })
            expect(html).toContain(
                '<div class="fw-trademark-notice">Fidus Writer<sup>®</sup> is a registered trademark.</div>'
            )
        } finally {
            ;(globalThis as Record<string, unknown>).gettext = prevGettext
        }
        const loginCss = readFileSync(join(pkgDir, "css", "login.css"), "utf-8")
        expect(loginCss).toMatch(
            /body\.fw-login-page \.fw-login-footer \.fw-trademark-notice\s*\{[^}]*flex-basis:\s*100%/
        )
    })

    test("footer CSS places trademark notice on its own cleared row", () => {
        const css = readFileSync(join(pkgDir, "css", "prelogin.css"), "utf-8")
        expect(css).toMatch(
            /\.fw-trademark-notice\s*\{[^}]*clear:\s*both;[^}]*font-size:\s*11px/
        )
    })
})
