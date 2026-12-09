import { Client } from '@notionhq/client'
import { fromMarkdown } from 'mdast-util-from-markdown'
import { define } from './define.ts'
import { trickApply } from './lib/trick.ts'

export type PageOptions = {
    client: Client
    dataSourceId: string
    pageId: string
    baseDir: string,
    trick: boolean
    mdastTree: boolean
    nodePath: typeof import('node:path')
    nodeFs: typeof import('node:fs/promises')
}

export async function pageCmd(options: PageOptions & {}): Promise<void> {
    // Noiton のページを Markdown  として取得
    const res = await options.client.pages.retrieveMarkdown({
        page_id: options.pageId,
        markdown_version: 'v2'
    })

    await options.nodeFs.mkdir(options.baseDir, { recursive: true })

    // markdown を各ファイル名用に準備
    const markdown = res.markdown

    // 保存
    if (!options.mdastTree) {
        // source ファイル
        const srcFilePath = options.nodePath.join(options.baseDir, define.srcFileName)
        // try ファイル
        const tryFilePath = options.nodePath.join(options.baseDir, define.tryFileName)
        // trick ファイル
        const trickFilePath = options.nodePath.join(options.baseDir, define.trickFileName)

        const srcContent = markdown
        const tryContent = markdown
        await Promise.all([
            options.nodeFs.writeFile(srcFilePath, srcContent),
            options.trick ? options.nodeFs.writeFile(trickFilePath, trickApply(markdown)) : options.nodeFs.writeFile(tryFilePath, tryContent)
        ])
    } else {
        // mdast ファイル
        const mdastFilePath = options.nodePath.join(options.baseDir, define.mdastFileName)
        const tree = fromMarkdown(markdown)
        await options.nodeFs.writeFile(mdastFilePath, JSON.stringify(tree))
    }
}
