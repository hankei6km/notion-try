#!/usr/bin/env node
import * as nodePath from 'node:path'
import * as nodeFs from 'node:fs/promises'
import yargs from 'yargs'
import { hideBin } from 'yargs/helpers'
import { Client } from '@notionhq/client'

import { pageCmd } from './page.ts'
import { updateCmd } from './update.ts'

yargs(hideBin(process.argv))
    .scriptName('notion-try')
    .env('NOTION_TRY')
    .command(
        'page',
        'Fetch pages as Markdown from Notion database',
        (yargs) =>
            yargs
                .env('NOTION_TRY')
                .option('auth', {
                    type: 'string',
                    describe: 'Notion integration token',
                    demandOption: true,
                })
                .option('data-source-id', {
                    type: 'string',
                    describe: 'Notion data source ID',
                    demandOption: true,
                })
                .option('page-id', {
                    type: 'string',
                    describe: 'Notion page ID',
                    demandOption: true,
                })
                .option('base-dir', {
                    type: 'string',
                    describe: 'Base directory for output',
                    demandOption: false,
                    default: process.cwd()
                })
                .option('trick', {
                    type: 'boolean',
                    describe: 'Use trick mode',
                    demandOption: false,
                    default: false
                })
                .option('mdast-tree', {
                    type: 'boolean',
                    describe: 'Save as mdast tree for debugging',
                    demandOption: false,
                    default: false
                }),
        async (argv) => {
            await pageCmd({
                client: new Client({ auth: argv.auth }),
                dataSourceId: argv.dataSourceId,
                pageId: argv.pageId,
                baseDir: argv.baseDir,
                trick: argv.trick,
                mdastTree: argv.mdastTree,
                nodePath: nodePath,
                nodeFs: nodeFs,
            })
        }
    )
    .command(
        'update',
        'Show the diff between source and try files',
        (yargs) =>
            yargs
                .env('NOTION_TRY')
                .option('auth', {
                    type: 'string',
                    describe: 'Notion integration token',
                    demandOption: true,
                })
                .option('data-source-id', {
                    type: 'string',
                    describe: 'Notion data source ID',
                    demandOption: true,
                })
                .option('page-id', {
                    type: 'string',
                    describe: 'Notion page ID',
                    demandOption: true,
                })
                .option('base-dir', {
                    type: 'string',
                    describe: 'Base directory for output',
                    demandOption: false,
                    default: process.cwd()
                })
                .option('trick', {
                    type: 'boolean',
                    describe: 'Use trick mode',
                    demandOption: false,
                    default: false
                })
                .option('comment', {
                    type: 'boolean',
                    describe: 'Enable commenting on the Notion page(experimental)',
                    demandOption: false,
                    default: false,
                })
                .option('comment-only', {
                    type: 'boolean',
                    describe: 'Comment only mode(experimental)',
                    demandOption: false,
                    default: false,
                })
                .option('comment-prefix', {
                    type: 'string',
                    describe: 'Prefix for comments on the Notion page(experimental)',
                    demandOption: false,
                    default: 'message'
                }),
        async (argv) => {
            await updateCmd({
                client: new Client({ auth: argv.auth }),
                dataSourceId: argv.dataSourceId,
                pageId: argv.pageId,
                baseDir: argv.baseDir,
                trick: argv.trick,
                comment: argv.comment,
                commentOnly: argv.commentOnly,
                commentPrefix: argv.commentPrefix,
                nodePath: nodePath,
                nodeFs: nodeFs,
            })
        }
    )
    .demandCommand(1)
    .help()
    .strict()
    .parse()
