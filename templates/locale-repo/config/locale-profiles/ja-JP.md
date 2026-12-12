# 日本語（日本）

- script: Jpan
- direction: ltr
- register: 技術文書体。簡潔・直接・二人称（「〜します」調で統一、です・ます調）。手順は命令形ではなく「〜をクリックします」の体言止め寄りで統一し、話し言葉や「私たち」は使わない
- punctuation: 全角の句読点（、。：；！？（）「」）。英数字・コード・製品名は半角のまま。和欧混植では原則スペースを入れない（例：RouterOSの設定）。中黒「・」は列挙のみ
- keep-verbatim: コード、コマンド、メニューパス、パラメータ名、列挙値、ファイルパス、アンカー、URL、製品名（RouterOS、MikroTik、WinBox、WebFig、CAPsMAN）
- preferred terms: interface→インターフェース；router→ルーター；firewall→ファイアウォール；bridge→ブリッジ；VLAN→VLAN（そのまま）；route→ルート；routing table→ルーティングテーブル；IP address→IPアドレス；gateway→ゲートウェイ；DHCP→DHCP（そのまま）；DNS→DNS（そのまま）；NAT→NAT（そのまま）；queue→キュー；log→ログ；client→クライアント；firmware→ファームウェア
- notes: 全角半角：句読点・括弧・コロンは全角、英数字とコードは半角。長音「ー」を省略しない（サーバー、ユーザー）。カタカナ語の末尾「ー」は製品表記に合わせる
- examples:
  - bad: このオプションはデフォルトで有効になっています。
    good: このオプションはデフォルトで有効です。
  - bad: 詳細については本文書を参照してください。
    good: 詳細は本文書を参照してください。
