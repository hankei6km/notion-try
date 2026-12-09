import type { Paragraph, Root } from 'mdast'
import type { Client, CommentObjectResponse } from '@notionhq/client'
import { toMarkdown } from 'mdast-util-to-markdown'
import { u } from 'unist-builder'


// discussion-urls="discussion://<pageId>/<blockId>/<discussionId>"
// discussion-urls="discussion://<pageId-1>/<blockId-1>/<discussionId-1>,discussion://<pageId-1>/<blockId-1>/<discussionId-2>"
// 1 つの discussion-urls に複数の discussion-url が指定される場合でも、
// pageId と blockId は同じである(Notion のドキュメントには明記されてないが、block の構造として異なることは考えにくい)

// コメント作成でダミーのブロックを親にした場合、不具合が多い。
// ダミーにブロックを削除するとコメントを操作できなくなる。
// 行に対応するブロックを探すのは難しい、また API でブロックにコメントを親にした場合、
// markdown 上ではは discussion-urls の中には含まれない。
// markdown で discussion-urls へ埋め込むことはできるが、UI 上でコメントが2重に付いた状態になる。
// よって、ページへコメントして、行の discussion-urls へ id を埋め込む。これも UI 上の表示がおかしいが、とりあえず。


export type Discussion = {
    id: string
    blockId: string
    url: string
    comments: CommentObjectResponse[]
}
export type MarkdownLine = {
    content: string
    node?: Paragraph
    blockId?: string // discussion-url から取得できる(blockId 部分)
    markedDiscussion?: {
        discussion: Discussion,
        updated: boolean
    }
    discussions?: Discussion[]
}
export type MarkdownLines = MarkdownLine[]
const spanOpenTag = new RegExp('^<span ([^]+)>$')
const spanCloseTag = new RegExp('^</span>$')

const commentText = (comment: CommentObjectResponse) => {
    return comment.rich_text.map(rt => rt.plain_text).join('')
}

export class MarkdownContent {
    private _lines: MarkdownLines
    constructor(markdown: string) {
        this._lines = []
        // markdnwon を行の配列にする。
        // 行から discussion-ursl を抽出する処理を行う。
        // - discussion-ursls が含まれている行を fromMarkdown でパース
        // - HTML Nodeであれば from でパース、先頭が span エレメントであれば、プロパティから discussion-url を取得する。
        // 米 この処理は行ってない(インラインコメントを試していたときの名残)
        for (const line of markdown.split('\n')) {
            const markdownLine: MarkdownLine = {
                content: line
            }
            this._lines.push(markdownLine)
        }
    }
    get lines(): MarkdownLines {
        return this._lines
    }
}

export type MessageItem = {
    label: string,
    message: string,
}

export type MessageGroup = Record<string, MessageItem[]>

export type MessageItemLines = { line: number, messages: MessageItem[] }[]


function isMessageSourceItem(item: unknown): item is { line: number, ruleId: string, message: string } {
    return typeof item === 'object' && item !== null &&
        'ruleId' in item && typeof (item as any).ruleId === 'string' &&
        'message' in item && typeof (item as any).message === 'string' &&
        'line' in item && typeof (item as any).line === 'number'
    //(!('fix' in item) || typeof (item as any).fix === 'boolean')
}

export class Messages {
    private content: MarkdownContent
    private commentBody: string = ''
    constructor(messages: unknown, content: MarkdownContent) {
        this.content = content
        if (!Array.isArray(messages)) {
            throw new Error('Messages must be an array')
        }
        const root: Root = u('root', [])
        for (const item of messages) {
            if (isMessageSourceItem(item)) {
                const line = item.line - 1 // Convert 1-based line number to 0-based index
                root.children.push(u('paragraph', [
                    u('inlineCode', `${line + 1}: ${this.content.lines[line].content}`), u('break'),
                    u('text', `${(item as any).fix ? '[fix] ' : ''}${item.message} : ${item.ruleId}`),
                ]))
            }
        }
        this.commentBody = toMarkdown(root)
    }
    get commentMarkdown(): string {
        return this.commentBody
    }
}


export class SyncComment {
    private client: Client
    private pageId: string
    //private markdown: string
    private commentPrefix: string
    private markdownContent: MarkdownContent
    constructor(options: {
        client: Client
        pageId: string
        markdown: string
        commentPrefix: string
    }) {
        this.client = options.client
        this.pageId = options.pageId
        //this.markdown = options.markdown
        this.markdownContent = new MarkdownContent(options.markdown)
        this.commentPrefix = options.commentPrefix
    }
    async sync(commentMarkdown: string) {
        let prevCommentId: string | undefined = undefined
        const currentComments: CommentObjectResponse[] = []

        let cursor: string | null = null
        do {
            const response = await this.client.comments.list({
                block_id: this.pageId,
                start_cursor: cursor
            })
            currentComments.push(...response.results)
            cursor = response.has_more ? response.next_cursor : null
        } while (cursor)

        for (const comment of currentComments) {
            if (commentText(comment).startsWith(this.commentPrefix)) {
                prevCommentId = comment.id
            }
        }
        if (prevCommentId) {
            if (commentMarkdown === '') {
                await this.client.comments.delete({
                    comment_id: prevCommentId
                })
            } else {
                const prefix = toMarkdown(u('paragraph', [u('text', `${this.commentPrefix}: `)]))
                await this.client.comments.update({
                    comment_id: prevCommentId,
                    markdown: `${prefix}${commentMarkdown}`,
                    markdown_version: 'v2'
                })
            }
        } else {
            if (commentMarkdown) {
                const prefix = toMarkdown(u('paragraph', [u('text', `${this.commentPrefix}: `)]))
                const commentRes = await this.client.comments.create({
                    parent: { block_id: this.pageId },
                    markdown: `${prefix}${commentMarkdown}`,
                    markdown_version: 'v2'
                })
            }
        }
    }
}
