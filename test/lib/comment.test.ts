import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { Messages, MarkdownContent, SyncComment } from '../../src/lib/comment.ts'

describe('Messages', () => {
    it('should create a Messages instance with comment markdown', () => {
        const markdown = 'Line 1\nLine 2\nLine 3'
        const content = new MarkdownContent(markdown)
        const messages = [
            { line: 1, ruleId: 'rule-1', message: 'Message 1' },
            { line: 2, ruleId: 'rule-2', message: 'Message 2' }
        ]
        const msg = new Messages(messages, content)
        assert(msg.commentMarkdown.includes('Message 1'))
        assert(msg.commentMarkdown.includes('Message 2'))
    })
    it('should throw an error when messages is not an array', () => {
        const markdown = 'Line 1\nLine 2\nLine 3'
        const content = new MarkdownContent(markdown)
        const messages = { line: 1, ruleId: 'rule-1', message: 'Message 1' }
        assert.throws(() => new Messages(messages, content))
    })
})

describe('SyncComment', () => {
    it('should create a comment with the correct markdown', async (t) => {
        class MockClient {
            comments = {
                list: async ({ block_id, start_cursor }: { block_id: string, start_cursor: string | null }) => {
                    return {
                        results: [],
                        has_more: false,
                        next_cursor: null
                    }
                },
                create: async ({ block_id, content }: { block_id: string, content: string }) => {
                    return {
                        id: 'mock-comment-id'
                    }
                }
            }
        }
        const markdown = 'mock-markdown-line-1\nmock-markdown-line-2'
        const client = new MockClient()
        const mockCreate = t.mock.method(client.comments, 'create')
        const syncComment = new SyncComment({
            client: client as any,
            pageId: 'mock-page-id',
            commentPrefix: 'mock-comment-prefix',
            markdown: markdown
        })
        const markdownContent = new MarkdownContent(markdown)
        const message = new Messages([
            { line: 1, ruleId: 'rule-1', message: 'Message 1' },
            { line: 2, ruleId: 'rule-2', message: 'Message 2' }
        ], markdownContent)
        await syncComment.sync(message.commentMarkdown)
        assert.deepStrictEqual(mockCreate.mock.calls.map(call => call.arguments), [
            [
                {
                    markdown: 'mock-comment-prefix:&#x20;\n' +
                        '`1: mock-markdown-line-1`\\\n' +
                        'Message 1 : rule-1\n' +
                        '\n' +
                        '`2: mock-markdown-line-2`\\\n' +
                        'Message 2 : rule-2\n',
                    markdown_version: 'v2',
                    parent: {
                        block_id: 'mock-page-id'
                    }
                }
            ]
        ])
    })
    it('should not create a comment when there are no messages', async (t) => {
        class MockClient {
            comments = {
                list: async ({ block_id, start_cursor }: { block_id: string, start_cursor: string | null }) => {
                    return {
                        results: [],
                        has_more: false,
                        next_cursor: null
                    }
                },
                create: async ({ block_id, content }: { block_id: string, content: string }) => {
                    return {
                        id: 'mock-comment-id'
                    }
                }
            }
        }
        const markdown = 'mock-markdown-line-1\nmock-markdown-line-2'
        const client = new MockClient()
        const mockCreate = t.mock.method(client.comments, 'create')
        const syncComment = new SyncComment({
            client: client as any,
            pageId: 'mock-page-id',
            commentPrefix: 'mock-comment-prefix',
            markdown: markdown
        })
        const markdownContent = new MarkdownContent(markdown)
        const message = new Messages([], markdownContent)
        await syncComment.sync(message.commentMarkdown)
        assert.strictEqual(mockCreate.mock.callCount(), 0)
    })
    it('should update the comment with the correct markdown', async (t) => {
        class MockClient {
            comments = {
                list: async ({ block_id, start_cursor }: { block_id: string, start_cursor: string | null }) => {
                    return {
                        results: [{
                            id: 'mock-comment-id-1',
                            rich_text: [{
                                type: 'rich_text',
                                plain_text: 'mock-comment-not-prefix'
                            }]
                        }, {
                            id: 'mock-comment-id-2',
                            rich_text: [{
                                type: 'rich_text',
                                plain_text: 'mock-comment-prefix'
                            }]
                        }
                        ],
                        has_more: false,
                        next_cursor: null
                    }
                },
                update: async ({ block_id, content }: { block_id: string, content: string }) => {
                    return {
                        id: 'mock-comment-id'
                    }
                }
            }
        }
        const markdown = 'mock-markdown-line-1\nmock-markdown-line-2'
        const client = new MockClient()
        const mockUpdate = t.mock.method(client.comments, 'update')
        const syncComment = new SyncComment({
            client: client as any,
            pageId: 'mock-page-id',
            commentPrefix: 'mock-comment-prefix',
            markdown: markdown
        })
        const markdownContent = new MarkdownContent(markdown)
        const message = new Messages([
            { line: 1, ruleId: 'rule-1', message: 'Message 1' },
            { line: 2, ruleId: 'rule-2', message: 'Message 2' }
        ], markdownContent)
        await syncComment.sync(message.commentMarkdown)
        assert.deepStrictEqual(mockUpdate.mock.calls.map(call => call.arguments), [
            [
                {
                    comment_id: 'mock-comment-id-2',
                    markdown: 'mock-comment-prefix:&#x20;\n' +
                        '`1: mock-markdown-line-1`\\\n' +
                        'Message 1 : rule-1\n' +
                        '\n' +
                        '`2: mock-markdown-line-2`\\\n' +
                        'Message 2 : rule-2\n',
                    markdown_version: 'v2',
                }
            ]
        ])
    })
    it('should delete the comment with the correct comment_id', async (t) => {
        class MockClient {
            comments = {
                list: async ({ block_id, start_cursor }: { block_id: string, start_cursor: string | null }) => {
                    return {
                        results: [{
                            id: 'mock-comment-id-1',
                            rich_text: [{
                                type: 'rich_text',
                                plain_text: 'mock-comment-not-prefix'
                            }]
                        }, {
                            id: 'mock-comment-id-2',
                            rich_text: [{
                                type: 'rich_text',
                                plain_text: 'mock-comment-prefix'
                            }]
                        }
                        ],
                        has_more: false,
                        next_cursor: null
                    }
                },
                delete: async ({ block_id, content }: { block_id: string, content: string }) => {
                    return {
                        id: 'mock-comment-id'
                    }
                }
            }
        }
        const markdown = 'mock-markdown-line-1\nmock-markdown-line-2'
        const client = new MockClient()
        const mockDelete = t.mock.method(client.comments, 'delete')
        const syncComment = new SyncComment({
            client: client as any,
            pageId: 'mock-page-id',
            commentPrefix: 'mock-comment-prefix',
            markdown: markdown
        })
        const markdownContent = new MarkdownContent(markdown)
        const message = new Messages([], markdownContent)
        await syncComment.sync(message.commentMarkdown)
        assert.deepStrictEqual(mockDelete.mock.calls.map(call => call.arguments), [
            [
                {
                    comment_id: 'mock-comment-id-2',
                }
            ]
        ])
    })
})
