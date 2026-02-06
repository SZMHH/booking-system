# アプリケーション起動手順

## ターミナルから起動する方法

### 1. プロジェクトディレクトリに移動

```bash
cd /Users/Coding/Cursor/booking-app
```

または、プロジェクトフォルダがある場所に移動：

```bash
cd booking-app
```

### 2. 開発サーバーを起動

```bash
npm run dev
```

### 3. ブラウザでアクセス

起動が完了すると、以下のメッセージが表示されます：

```
  ▲ Next.js 16.1.6
  - Local:        http://localhost:3000
  - Network:      http://192.168.x.x:3000
```

ブラウザで **http://localhost:3000** を開いてください。

## その他のコマンド

### ビルド（本番用）

```bash
npm run build
```

### 本番サーバー起動

```bash
npm start
```

### リント（コードチェック）

```bash
npm run lint
```

## トラブルシューティング

### ポート3000が既に使用されている場合

別のポートで起動：

```bash
PORT=3001 npm run dev
```

### 依存関係がインストールされていない場合

```bash
npm install
```

### 環境変数が設定されていない場合

`.env.local`ファイルが存在するか確認：

```bash
cat .env.local
```

存在しない場合は、`.env.local.example`をコピーして設定：

```bash
cp .env.local.example .env.local
# .env.localを編集してSupabaseのURLとキーを設定
```

## 開発サーバーの停止

ターミナルで `Ctrl + C` を押すと停止します。
