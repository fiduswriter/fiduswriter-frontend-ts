import {describe, expect, test} from "@jest/globals"

import {
    documentTypes,
    filterDocuments,
    sortDocuments
} from "../src/documents/overview/filters.js"

const doc = (id: number, title: string, template: string) => ({
    id,
    title,
    template,
    added: 1000 + id,
    updated: 2000 + id,
    owner: {id: 1, name: "Anne Wittorf-Kojima"}
})

const documents = [
    doc(1, "Alpha", "Standard Article"),
    doc(2, "Beta", "JNA Article"),
    doc(3, "Gamma", "Standard Article")
]

describe("document overview filters", () => {
    test("lists the document types present in the list", () => {
        expect(documentTypes(documents)).toEqual([
            "JNA Article",
            "Standard Article"
        ])
    })

    test("filters by document type", () => {
        const filtered = filterDocuments(documents, {
            documentType: "JNA Article"
        })
        expect(filtered.map(d => d.title)).toEqual(["Beta"])
    })

    test("composes the type filter with the search term", () => {
        const filtered = filterDocuments(documents, {
            documentType: "Standard Article",
            searchTerm: "alp"
        })
        expect(filtered.map(d => d.title)).toEqual(["Alpha"])
    })

    test("an empty type filter keeps every document", () => {
        expect(filterDocuments(documents, {documentType: null})).toHaveLength(
            3
        )
    })

    test("sorts by a column in both directions", () => {
        const keys = {3: "title"} as const
        expect(
            sortDocuments(documents, {column: 3, dir: "asc"}, keys).map(
                d => d.title
            )
        ).toEqual(["Alpha", "Beta", "Gamma"])
        expect(
            sortDocuments(documents, {column: 3, dir: "desc"}, keys).map(
                d => d.title
            )
        ).toEqual(["Gamma", "Beta", "Alpha"])
    })

    test("keeps the order for an unknown column", () => {
        expect(
            sortDocuments(documents, {column: 99, dir: "asc"}, {}).map(
                d => d.title
            )
        ).toEqual(["Alpha", "Beta", "Gamma"])
    })
})
