import type { Options } from 'mdast-util-to-markdown'
import { defaultHandlers } from 'mdast-util-to-markdown'
import type { Root, Parent, Literal, Paragraph, Html, List, ListItem } from 'mdast'
import { convert } from 'unist-util-is'
import { fromMarkdown } from 'mdast-util-from-markdown'
import { toMarkdown } from 'mdast-util-to-markdown'
import { spliceChildren } from '@hankei6km/unist-util-splice-children'
import * as folders from '@hankei6km/unist-util-splice-children/utils/folders'

const isParagraph = convert((node): node is Paragraph => {
    return node.type === 'paragraph'
})
const isInlineHtml = convert((node): node is Html => {
    return node.type === 'html'
})
const isSpanCommentOpen = convert((node): node is Html => {
    if (isInlineHtml(node) && node.value.startsWith('<span ')) {
        return true
    }
    return false
})
const isSpanCommentClose = convert((node): node is Html => {
    if (isInlineHtml(node) && node.value === '</span>') {
        return true
    }
    return false
})

const isList = convert((node): node is List => {
    return node.type === 'list'
})
const isListItem = convert((node): node is ListItem => {
    return node.type === 'listItem'
})
const isSpanParagraph = convert((node): node is Paragraph => {
    if (isParagraph(node) && node.children.length > 1) {
        if (isSpanCommentOpen(node.children[0]) && isSpanCommentClose(node.children[node.children.length - 1])) {
            return true
        }
    }
    return false
})
const isTrickedSpanParagraph = convert((node): node is Paragraph => {
    if (isParagraph(node) && node.children.length > 1) {
        if (isSpanCommentOpen(node.children[0]) && isSpanCommentClose(node.children[1])) {
            return true
        }
    }
    return false
})

export function spanCommentApply(tree: Root | Parent, markdown: string) {
    // 操作は markdown に対して行う。
    let _markdown = markdown
    function _spanCommentApply(tree: Root | Parent) {
        spliceChildren(tree, {
            ...folders.getCallbacks({
                folders: [{
                    // 全体が span コメントで囲まれたパラグラフ
                    label: 'spanParagraph' as const,
                    check: (node) => isSpanParagraph(node) ? [node] : [],
                    fold: false
                }, {
                    label: 'list' as const,
                    check: (node) => isList(node) ? [node] : [],
                    fold: false
                }, {
                    label: 'others' as const,
                    check: (node) =>
                        !isSpanParagraph(node) && !isList(node)
                            ? [node as Parent & Literal] : [],
                    fold: true
                }],
            }),
            mapper: (item) => {
                if (folders.select(item, 'spanParagraph')) {
                    // 全体を囲む span を先頭の空要素にする。
                    // 前: <span discussion-urls="">content</span>
                    // 後: <span discussion-urls=""></span>content
                    const spanOpen = item.contents[0].children[0]
                    const spanClose = item.contents[0].children[item.contents[0].children.length - 1]
                    const content = item.contents[0].children.slice(1, -1)
                    item.contents[0].children = [spanOpen, spanClose, ...content]
                    // markdowb 文字列を操作する
                    const openTagEndOffset = spanOpen.position?.end.offset ?? 0
                    const closeTagStartOffset = spanClose.position?.start.offset ?? 0
                    const closeTagEndOffset = spanClose.position?.end.offset ?? 0
                    _markdown = _markdown.slice(0, openTagEndOffset) + _markdown.slice(closeTagStartOffset, closeTagEndOffset) + _markdown.slice(openTagEndOffset, closeTagStartOffset) + _markdown.slice(closeTagEndOffset)
                    return [item]
                } else if (folders.select(item, 'list')) {
                    for (const listItem of item.contents[0].children) {
                        if (isListItem(listItem)) {
                            // 再帰的に spanCommentApply を適用
                            _spanCommentApply(listItem)
                        }
                    }
                    return [item]
                }
                return [item]
            }
        })
    }
    _spanCommentApply(tree)
    return _markdown
}

export function spanCommentWipe(tree: Root | Parent, markdown: string) {
    // 操作は markdown に対して行う。
    let _markdown = markdown
    function _spanCommentWipe(tree: Root | Parent) {
        spliceChildren(tree, {
            ...folders.getCallbacks({
                folders: [{
                    // 先頭に空の span があり、その後に content が続くパラグラフ
                    label: 'trickedSpanParagraph' as const,
                    check: (node) => isTrickedSpanParagraph(node) ? [node] : [],
                    fold: false
                }, {
                    label: 'list' as const,
                    check: (node) => isList(node) ? [node] : [],
                    fold: false
                }, {
                    label: 'others' as const,
                    check: (node) =>
                        !isTrickedSpanParagraph(node) && !isList(node)
                            ? [node as Parent & Literal] : [],
                    fold: true
                }],
            }),
            mapper: (item) => {
                if (folders.select(item, 'trickedSpanParagraph')) {
                    // 先頭の空の span を全体を囲む span を先頭の空要素にする。
                    // 前: <span discussion-urls=""></span>content
                    // 後: <span discussion-urls="">content</span>
                    const spanOpen = item.contents[0].children[0]
                    const spanClose = item.contents[0].children[1]
                    const content = item.contents[0].children.slice(2)
                    item.contents[0].children = [spanOpen, ...content, spanClose]
                    // markdowb 文字列を操作する
                    const openTagEndOffset = spanOpen.position?.end.offset ?? 0
                    const closeTagStartOffset = spanClose.position?.start.offset ?? 0
                    const closeTagEndOffset = spanClose.position?.end.offset ?? 0
                    const contentEndOffset = content[content.length - 1].position?.end.offset ?? 0
                    _markdown = _markdown.slice(0, openTagEndOffset) + _markdown.slice(closeTagEndOffset, contentEndOffset) + _markdown.slice(closeTagStartOffset, closeTagEndOffset) + _markdown.slice(contentEndOffset)
                    return [item]
                } else if (folders.select(item, 'list')) {
                    for (const listItem of item.contents[0].children) {
                        if (isListItem(listItem)) {
                            // 再帰的に spanCommentWipe を適用
                            _spanCommentWipe(listItem)
                        }
                    }
                    return [item]
                }
                return [item]
            }
        })
    }
    _spanCommentWipe(tree)
    return _markdown
}

const blockOpenTag = [
    new RegExp('^<p>$'),
    new RegExp('^<callout[^>]*>$'),
    // トグルの 1 行目はタイトル扱いになる。ここでは無視する。
    // textlint ではチェックの対象から外れる(その方が都合よいことも多多ので許容する)。
    //new RegExp('^<toggle[^>]*>$'),
    new RegExp('^<columns>$'),
    new RegExp('^<column>$')
]
const blockCloseTag = [
    new RegExp('^</p>$'),
    new RegExp('^</callout>$'),
    new RegExp('^</toggle>$'),
    new RegExp('^</columns>$'),
    new RegExp('^</column>$')
]
export function blockApplyHandlers(lines: string[]): Options['handlers'] {
    let d = 0
    return {
        'paragraph': (node, parent, state, info) => {
            const content = defaultHandlers.paragraph(node, parent, state, info)
            if (parent && parent.type === 'root') {
                // block の開始タグや終了タグの前後に空行を挿入する。
                // この操作は lines[] に対して行う。
                // 文字列による操作なので危ない、他に方法があれば切り替える検討をする
                const _lines = lines.slice(node.position.start.line - 1 + d, node.position.end.line + d).flatMap(line => {
                    if (blockOpenTag.some(regex => regex.test(line))) {
                        // block の開始タグと思われるタグ行の下に空行を挿入する
                        return [line, '']
                    } else if (blockCloseTag.some(regex => regex.test(line))) {
                        // block の終了タグと思われるタグ行の上に空行を挿入する
                        return ['', line]
                    }
                    return [line]
                })
                const sourceRange = node.position.end.line - node.position.start.line + 1
                const appliedRange = _lines.length
                lines.splice(node.position.start.line - 1 + d, sourceRange, ..._lines)
                d += appliedRange - sourceRange
                return _lines.join('\n')
            }
            return content
        },
        'html': (node, parent) => {
            const content = defaultHandlers.html(node)
            if (parent && parent.type === 'root') {
                // block の開始タグや終了タグの前後に空行を挿入する
                // この操作は lines[] に対して行う。
                // 文字列による操作なので危ない、他に方法があれば切り替える検討をする
                const _lines = lines.slice(node.position.start.line - 1 + d, node.position.end.line + d).flatMap(line => {
                    if (blockOpenTag.some(regex => regex.test(line))) {
                        // block の開始タグと思われるタグ行の下に空行を挿入する
                        return [line, '']
                    } else if (blockCloseTag.some(regex => regex.test(line))) {
                        // block の終了タグと思われるタグ行の上に空行を挿入する
                        return ['', line]
                    }
                    return [line]
                })
                const sourceRange = node.position.end.line - node.position.start.line + 1
                const appliedRange = _lines.length
                lines.splice(node.position.start.line - 1 + d, sourceRange, ..._lines)
                d += appliedRange - sourceRange
                return _lines.join('\n')
            }
            return content
        }
    }
}

export function blockApply(markdown: string): string {
    const lines = markdown.split('\n')
    // tree にして戻すときに handlers を使って lines[] を更新する。
    // toMarkdwon の結果を使わないのは、mdast 処理によるエスケープ処理などの影響を避けるため。
    const applied = toMarkdown(fromMarkdown(markdown), { handlers: blockApplyHandlers(lines) })
    return lines.join('\n')
    //return applied
}

export function trickApply(markdown: string): string {
    const applied = blockApply(markdown)
    const tree = fromMarkdown(applied)
    //blockApply(tree)
    return spanCommentApply(tree, applied)
}

export function trickWipe(markdown: string): string {
    const tree = fromMarkdown(markdown)
    // block の wipe はしない。
    // - 更新に影響しないようになっている(はず)
    // - textlint のエラー表示で行がずれないようにする
    //   - span の方はカラムがずれるが、そこは許容する
    return spanCommentWipe(tree, markdown)
}
