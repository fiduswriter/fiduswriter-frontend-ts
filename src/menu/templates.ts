import type {NavItem} from "../types.js"

export const siteMenuDrawerTemplate = ({
    navItems,
    getAccessKeyHTML
}: {
    navItems: NavItem[]
    getAccessKeyHTML: (text: string, keys?: string) => string
}): string =>
    `<ul class="fw-navigation-list">
    ${navItems
        .map(
            navItem =>
                `<li><a href="${navItem.url}" title="${navItem.title}"${
                    navItem.active ? ' aria-current="page"' : ""
                }>
                    ${getAccessKeyHTML(navItem.text, navItem.keys)}
                </a></li>`
        )
        .join("")}
    </ul>`
