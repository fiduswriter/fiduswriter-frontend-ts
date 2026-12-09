/**
 * The document overview's filter and sort logic.
 *
 * It is kept separate from the overview page so it can be unit tested
 * without loading the whole editor.
 */

export interface OverviewDocument {
    id: number
    title: string
    template: string
    added: number
    updated: number
    owner: {id: number; name: string}
}

export interface SortOption {
    /** The data column to sort by. */
    column: number
    /** The label shown in the control. */
    label: string
}

export interface SortValue {
    column: number
    dir: "asc" | "desc"
}

/**
 * The document types (template titles) present in the given list.
 */
export const documentTypes = (
    documents: readonly OverviewDocument[]
): string[] => {
    const types = new Set<string>()
    documents.forEach(doc => {
        if (doc.template) {
            types.add(doc.template)
        }
    })
    return Array.from(types).sort((a, b) => a.localeCompare(b))
}

/**
 * The documents matching the type filter and the search term.
 */
export const filterDocuments = (
    documents: readonly OverviewDocument[],
    {
        documentType = null,
        searchTerm = ""
    }: {documentType?: string | null; searchTerm?: string}
): OverviewDocument[] => {
    const needle = searchTerm.trim().toLocaleLowerCase()
    return documents.filter(doc => {
        if (documentType && doc.template !== documentType) {
            return false
        }
        if (needle && !doc.title.toLocaleLowerCase().includes(needle)) {
            return false
        }
        return true
    })
}

/**
 * Sort the documents by the chosen column and direction.
 */
export const sortDocuments = <T extends OverviewDocument>(
    documents: readonly T[],
    value: SortValue,
    keys: Record<number, keyof T>
): T[] => {
    const key = keys[value.column]
    if (!key) {
        return documents.slice()
    }
    const direction = value.dir === "desc" ? -1 : 1
    return documents.slice().sort((a, b) => {
        const left = a[key] ?? ""
        const right = b[key] ?? ""
        if (left === right) {
            return 0
        }
        return (left > right ? 1 : -1) * direction
    })
}
