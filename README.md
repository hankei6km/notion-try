# notion-try

Notion の Markdown コンテンツ用(Notion-flavored Markdown format) API を利用して、Notion ページの取得と更新を行うコマンドラインツール。

主に [textlint](https://textlint.org/) の `--fix` での利用を想定している。

## インストール

```sh
npm install -g @hankei6km/notion-try
```

## Notion 側の前準備

### データベース(とその配下のデータソース)とコネクト

1. コネクト(Integration) を作成
    - 必要な権限
      - `page` コマンドを使う場合は「コンテンツを読み取る」
      - `update` コマンドを使う場合は「コンテンツを更新」
      - コメント機能を使う場合は「コメントを読み取る」と「コメントを挿入」
1. 取得したいページまたはページを含むデータソースへコネクトを追加

## 使い方

```console
$ notion-try page --help

notion-try page

Fetch pages as Markdown from Notion database

Options:
  --version         Show version number                                [boolean]
  --help            Show help                                          [boolean]
  --auth            Notion integration token                 [string] [required]
  --data-source-id  Notion data source ID                    [string] [required]
  --page-id         Notion page ID                           [string] [required]
  --base-dir        Base directory for output
                                    [string] [default: "/workspaces/notion-try"]
  --trick           Use trick mode                    [boolean] [default: false]
  --mdast-tree      Save as mdast tree for debugging  [boolean] [default: false]

$ notion-try update --help

notion-try update

Show the diff between source and try files

Options:
  --version         Show version number                                [boolean]
  --help            Show help                                          [boolean]
  --auth            Notion integration token                 [string] [required]
  --data-source-id  Notion data source ID                    [string] [required]
  --page-id         Notion page ID                           [string] [required]
  --base-dir        Base directory for output
                                    [string] [default: "/workspaces/notion-try"]
  --trick           Use trick mode                    [boolean] [default: false]
  --comment         Enable commenting on the Notion page(experimental)
                                                      [boolean] [default: false]
  --comment-only    Comment only mode(experimental)   [boolean] [default: false]
  --comment-prefix  Prefix for comments on the Notion page(experimental)
                                                   [string] [default: "message"]
```

`notion-try page` で Notion ページを Markdown ファイルとして保存し、そのファイルを編集した後に、`notion-try update` で Notion ページを更新する。

```sh
notion-try page '<page-id>' --base-dir '<output-directory>' # Markdown ファイルとして保存
vim '<output-directory>/try.md' # 更新用ファイルを編集
notion-try patch '<page-id>' --base-dir '<output-directory>' # <output-directory>/try.md を利用して Notion ページを更新
```

`notion-try page` では `<output-directory>/source.md` も保存される(`diff` 用の元データとして利用する想定)。

### `--trick`

Notion が作成した Markdown は textlint ツールなどで扱いにくい表記となっている。これを緩和するためのオプションとして `--trick` と利用する。

`--trick` を指定するとと `try.md` の代わりに `trick.md` が利用される。

- `<span>` で全体を囲む行(パラグラフ)に以下の処理を行う
  - 保存時に `<span>` タグを先頭に移動する(空のタグになる)
  - 更新時に先頭の `<span>` タグを戻す(全体を囲むようにする)
- ブロックを表現する HTML タグだけの行に以下の処理を行う
  - 保存時に、オープンするタグなら下に、クローズするタグなら上に空行を挿入
  - 更新時にはその空行を維持する

### textlint との連携

以下のシェルスクリプトを `notion-try-textlint.sh` として保存し、実行することで、Notion ページを取得して textlint による確認を実行できる。textlint のエラーはページのコメントとして追加される。

`--fix` オプションを指定すると、textlint の自動修正が Notion のページに反映される。

```bash
#!/bin/bash
set -e
set -u
set -o pipefail

if [ "$#" -lt 2 ]; then
    echo "Usage: $(basename "${0}") --page-id <page_id> [--fix]"
    exit 1
fi

while [[ "$#" -gt 0 ]]; do
    case $1 in
    --page-id)
        PAGE_ID="$2"
        shift
        ;;
    --fix)
        FIX="--fix"
        ;;
    *)
        echo "Unknown parameter passed: $1"
        exit 1
        ;;
    esac
    shift
done

if [ -n "${PAGE_ID:-}" ]; then
    FIX="${FIX:-}"
    TEMP_DIR=$(mktemp -d)
    trap 'rm -rf "${TEMP_DIR}"' EXIT

    notion-try page --base-dir "${TEMP_DIR}" --trick --page-id "${PAGE_ID}"

    if [ -n "${FIX:-}" ]; then
        textlint --format json --fix "${TEMP_DIR}/trick.md" | jq '.[].messages' -r >"${TEMP_DIR}/messages.json" || true
        notion-try update --base-dir "${TEMP_DIR}" --trick --page-id "${PAGE_ID}" --comment
    else
        textlint --format json "${TEMP_DIR}/trick.md" | jq '.[].messages' -r >"${TEMP_DIR}/messages.json" || true
        notion-try update --base-dir "${TEMP_DIR}" --trick --page-id "${PAGE_ID}" --comment --comment-only
    fi
    #cat "${TEMP_DIR}/messages.json"

else
    echo "Page ID is not set"
    exit 1
fi
```

なお、Notion ではインラインコードを `<code>` タグで囲む形で表現する。よって、インラインコード内を textlint のルールからら除外するには、対応が必要となる。

以下、ルールから除外する例。

1. [textlint-filter-rule-allowlist](https://github.com/textlint/textlint-filter-rule-allowlist) をインストール
1. `.textlintrc` に以下の設定を追加

    ```json
      "filters": {
        "allowlist": {
          "allow": [
            "/<code>[^<]*<\\/code>/"
          ]
        }
      }
    ```

## License

MIT License

Copyright (c) 2026 hankei6km
