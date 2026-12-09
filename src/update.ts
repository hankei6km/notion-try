import { Client } from '@notionhq/client'

import { define } from './define.ts'
import { trickWipe } from './lib/trick.ts'
import { Messages, SyncComment, MarkdownContent } from './lib/comment.ts'

export type PatchOptions = {
    client: Client
    dataSourceId: string
    pageId: string
    baseDir: string
    trick: boolean
    comment: boolean
    commentOnly: boolean
    commentPrefix: string
    nodePath: typeof import('node:path')
    nodeFs: typeof import('node:fs/promises')
}

export async function updateCmd(options: PatchOptions) {
    // try ファイルを取得
    const tryFilePath = options.nodePath.join(options.baseDir, options.trick ? define.trickFileName : define.tryFileName)
    //const trickFilePath = options.nodePath.join(options.baseDir, define.trickFileName)
    let tryContent = await options.nodeFs.readFile(tryFilePath, 'utf-8')
    if (options.trick) {
        tryContent = trickWipe(tryContent)
    }
    if (options.comment) {
        const messagesFileePath = options.nodePath.join(options.baseDir, define.messagesFileName)
        const syncComment = new SyncComment({
            client: options.client,
            pageId: options.pageId,
            //commentPrefix: 'comment: ',
            commentPrefix: options.commentPrefix,
            markdown: tryContent
        })
        const markdownContent = new MarkdownContent(tryContent)
        const message = new Messages(JSON.parse(await options.nodeFs.readFile(messagesFileePath, 'utf-8')), markdownContent)
        await syncComment.sync(message.commentMarkdown)
    }

    if (!options.comment || options.comment && !options.commentOnly) {
        const res = options.client.pages.updateMarkdown({
            page_id: options.pageId,
            type: 'replace_content',
            replace_content: { new_str: tryContent },
            markdown_version: 'v2'
        })
    }
}
