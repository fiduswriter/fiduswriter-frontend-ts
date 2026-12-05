import {describe, test, expect, beforeAll} from "@jest/globals"

import {
    profileBasicsTemplate,
    profileEditorTemplate
} from "../src/user/profile/templates.js"

beforeAll(() => {
    ;(globalThis as Record<string, unknown>).gettext = (s: string) => s
})

const user = (preferences: Record<string, unknown>): Record<string, unknown> => ({
    username: "johndoe",
    first_name: "John",
    last_name: "Doe",
    language: "",
    avatar: null,
    emails: [],
    socialaccounts: [],
    preferences
})

const renderEditorCheckbox = (
    preferences: Record<string, unknown>,
    id: string
) => {
    const container = document.createElement("div")
    container.innerHTML = profileEditorTemplate(user(preferences))
    return container.querySelector(`input#${id}`)
}

describe("profileEditorTemplate editor preference checkboxes", () => {
    test("renders the grammar-check-continuous checkbox", () => {
        const container = document.createElement("div")
        container.innerHTML = profileEditorTemplate(user({}))
        const checkbox = container.querySelector("input#grammar-check-continuous")
        expect(checkbox).not.toBeNull()
        expect(checkbox?.getAttribute("type")).toBe("checkbox")
        expect(container.textContent).toContain(
            "Continuous spell and grammar checking"
        )
    })

    test("grammar-check-continuous is checked when the preference is true", () => {
        const checkbox = renderEditorCheckbox(
            {grammar_check_continuous: true},
            "grammar-check-continuous"
        )
        expect(checkbox?.hasAttribute("checked")).toBe(true)
    })

    test("grammar-check-continuous is unchecked when the preference is absent or false", () => {
        expect(
            renderEditorCheckbox({}, "grammar-check-continuous")?.hasAttribute(
                "checked"
            )
        ).toBe(false)
        expect(
            renderEditorCheckbox(
                {grammar_check_continuous: false},
                "grammar-check-continuous"
            )?.hasAttribute("checked")
        ).toBe(false)
    })

    test("still renders the inline-references and inline-math checkboxes", () => {
        const container = document.createElement("div")
        container.innerHTML = profileEditorTemplate(
            user({inline_references: true, inline_math: false})
        )
        expect(
            container
                .querySelector("input#inline-references")
                ?.hasAttribute("checked")
        ).toBe(true)
        expect(
            container.querySelector("input#inline-math")?.hasAttribute("checked")
        ).toBe(false)
    })
})

describe("profileBasicsTemplate identity fields and 2FA switch", () => {
    test("renders username/first/last name fields with the current values", () => {
        const container = document.createElement("div")
        container.innerHTML = profileBasicsTemplate(user({}))
        expect(
            (container.querySelector("#username") as HTMLInputElement)?.value
        ).toBe("johndoe")
        expect(
            (container.querySelector("#first_name") as HTMLInputElement)?.value
        ).toBe("John")
        expect(
            (container.querySelector("#last_name") as HTMLInputElement)?.value
        ).toBe("Doe")
    })

    test("renders the 2FA switch host when two-factor is enabled", () => {
        const container = document.createElement("div")
        container.innerHTML = profileBasicsTemplate(user({}), {
            TWO_FACTOR_ENABLED: true
        })
        expect(container.querySelector("#two-factor-switch-host")).not.toBeNull()
        expect(container.querySelector("#two-factor-status")).not.toBeNull()
    })

    test("omits the 2FA section when two-factor is not enabled", () => {
        const container = document.createElement("div")
        container.innerHTML = profileBasicsTemplate(user({}), {})
        expect(container.querySelector("#two-factor-switch-host")).toBeNull()
    })
})

