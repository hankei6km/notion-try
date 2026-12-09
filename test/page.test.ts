import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { pageCmd } from '../src/page.ts'
import { define } from '../src/define.ts'

describe('pageCmd', () => {
    class MockClient {
        pages = {
            retrieveMarkdown: async ({ page_id, markdown_version }: { page_id: string, markdown_version: string }) => {
                return { markdown: '# Mock Markdown Content\n<span prop="value">text</span>' }
            }
        }
    }
    it('should save the page as markdown', async (t) => {
        const client = new MockClient()
        const mockRetrieveMarkdown = t.mock.method(client.pages, 'retrieveMarkdown')
        const pageId = 'test-page-id'
        const baseDir = './test-output'
        const nodePath = {
            join: t.mock.fn((...args: string[]) => args.join('/'))
        }
        const nodeFs = {
            mkdir: t.mock.fn(),
            writeFile: t.mock.fn()
        }
        await pageCmd({
            client: client as any,
            dataSourceId: 'test-data-source-id',
            pageId: pageId,
            baseDir: baseDir,
            trick: false,
            mdastTree: false,
            nodePath: nodePath as unknown as typeof import('node:path'),
            nodeFs: nodeFs as unknown as typeof import('node:fs/promises')
        })
        assert.deepStrictEqual(nodeFs.mkdir.mock.calls.map(call => call.arguments), [[baseDir, { recursive: true }]])
        assert.deepStrictEqual(nodeFs.writeFile.mock.calls.map(call => call.arguments), [[
            `${baseDir}/${define.srcFileName}`, '# Mock Markdown Content\n<span prop="value">text</span>'
        ], [
            `${baseDir}/${define.tryFileName}`, '# Mock Markdown Content\n<span prop="value">text</span>'
        ]])
        assert.deepStrictEqual(mockRetrieveMarkdown.mock.calls.map(call => call.arguments), [[
            {
                page_id: pageId,
                markdown_version: 'v2'
            }
        ]])
    })
    it('should save the page as markdown with trick mode', async (t) => {
        const client = new MockClient()
        const mockRetrieveMarkdown = t.mock.method(client.pages, 'retrieveMarkdown')
        const pageId = 'test-page-id'
        const baseDir = './test-output'
        const nodePath = {
            join: t.mock.fn((...args: string[]) => args.join('/'))
        }
        const nodeFs = {
            mkdir: t.mock.fn(),
            writeFile: t.mock.fn()
        }
        await pageCmd({
            client: client as any,
            dataSourceId: 'test-data-source-id',
            pageId: pageId,
            baseDir: baseDir,
            trick: true,
            mdastTree: false,
            nodePath: nodePath as unknown as typeof import('node:path'),
            nodeFs: nodeFs as unknown as typeof import('node:fs/promises')
        })
        assert.deepStrictEqual(nodeFs.mkdir.mock.calls.map(call => call.arguments), [[baseDir, { recursive: true }]])
        assert.deepStrictEqual(nodeFs.writeFile.mock.calls.map(call => call.arguments), [[
            `${baseDir}/${define.srcFileName}`, '# Mock Markdown Content\n<span prop="value">text</span>'
        ], [
            `${baseDir}/${define.trickFileName}`, '# Mock Markdown Content\n<span prop="value"></span>text'
        ]])
        assert.deepStrictEqual(mockRetrieveMarkdown.mock.calls.map(call => call.arguments), [[
            {
                page_id: pageId,
                markdown_version: 'v2'
            }
        ]])
    })
    it('should save the page as markdown with trick mode', async (t) => {
        const client = new MockClient()
        const mockRetrieveMarkdown = t.mock.method(client.pages, 'retrieveMarkdown')
        const pageId = 'test-page-id'
        const baseDir = './test-output'
        const nodePath = {
            join: t.mock.fn((...args: string[]) => args.join('/'))
        }
        const nodeFs = {
            mkdir: t.mock.fn(),
            writeFile: t.mock.fn()
        }
        await pageCmd({
            client: client as any,
            dataSourceId: 'test-data-source-id',
            pageId: pageId,
            baseDir: baseDir,
            trick: false,
            mdastTree: true,
            nodePath: nodePath as unknown as typeof import('node:path'),
            nodeFs: nodeFs as unknown as typeof import('node:fs/promises')
        })
        assert.deepStrictEqual(nodeFs.mkdir.mock.calls.map(call => call.arguments), [[baseDir, { recursive: true }]])
        assert.deepStrictEqual(nodeFs.writeFile.mock.calls.map(call => call.arguments.length), [
            2
        ])
        assert.deepStrictEqual(nodeFs.writeFile.mock.calls.map(call => call.arguments[0]), [
            `${baseDir}/${define.mdastFileName}`
        ])
        assert.deepStrictEqual(nodeFs.writeFile.mock.calls.map(call => JSON.parse(call.arguments[1]).type), [
            'root' // type="root" が確認できれば良しとする。１
        ])
        assert.deepStrictEqual(mockRetrieveMarkdown.mock.calls.map(call => call.arguments), [[
            {
                page_id: pageId,
                markdown_version: 'v2'
            }
        ]])
    })
})
