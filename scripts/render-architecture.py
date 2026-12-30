"""Export the reviewed project architecture as SVG and PNG without extra packages.

Run from any directory: python scripts/render-architecture.py
Uses Windows System.Drawing for PNG rendering; no browser or extra packages.
"""

from datetime import date
from html import escape
from pathlib import Path
import os
import struct
import subprocess


ROOT = Path(__file__).resolve().parents[1]
WIDTH, HEIGHT = 3200, 2540
INK = '#172a43'
MUTED = '#50617a'
BLUE = '#2465c7'
TEAL = '#087d77'
PURPLE = '#7653b4'
AMBER = '#ac6714'
parts = []


def rect(x, y, w, h, fill, stroke='none', radius=20, dash=False):
    parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{radius}" '
                 f'fill="{fill}" stroke="{stroke}" stroke-width="2" '
                 f'{chr(32) + "stroke-dasharray=\"10 8\"" if dash else ""}/>')


def text(x, y, value, size=25, color=INK, weight=400):
    parts.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}" '
                 f'font-weight="{weight}">{escape(value)}</text>')


def lines(x, y, values, size=25, color=MUTED, step=39):
    for index, value in enumerate(values):
        text(x, y + index * step, value, size, color)


def card(x, y, w, h, title, body, color=BLUE, fill='#ffffff', size=25):
    rect(x, y, w, h, fill, '#d5deea', 18)
    rect(x, y + 20, 6, h - 40, color, radius=3)
    text(x + 27, y + 45, title, 31, color, 700)
    lines(x + 27, y + 86, body, size=size, step=35)


def arrow(points, color=BLUE, dashed=False, both=False):
    coordinates = ' '.join(f'{x},{y}' for x, y in points)
    marker = 'amber' if color == AMBER else 'teal' if color == TEAL else 'purple' if color == PURPLE else 'blue'
    parts.append(f'<polyline points="{coordinates}" fill="none" stroke="{color}" '
                 f'stroke-width="3.5" stroke-linejoin="round" '
                 f'marker-end="url(#{marker})" '
                 f'{"marker-start=\"url(#" + marker + "-start)\"" if both else ""} '
                 f'{"stroke-dasharray=\"12 9\"" if dashed else ""}/>')


def label(x, y, value, color=BLUE, size=22):
    w = sum(size * (1 if ord(c) > 255 else .55) for c in value) + 24
    rect(x - 10, y - size - 3, w, size + 15, '#f5f8fc', radius=6)
    text(x, y, value, size, color, 600)


parts.append(f'<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{HEIGHT}" viewBox="0 0 {WIDTH} {HEIGHT}">')
parts.append('<title>NEXUS 區塊鏈平台完整系統架構</title>')
parts.append('<desc>依本機 Nuxt 前端及相鄰 Spring Boot 後端原始碼整理。實線表示已存在的程式呼叫，虛線表示尚待前端串接的後端 REST API。</desc>')
parts.append('<defs>')
for name, color in [('blue', BLUE), ('teal', TEAL), ('purple', PURPLE), ('amber', AMBER)]:
    parts.append(f'<marker id="{name}" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M1,1 L11,6 L1,11 Z" fill="{color}"/></marker>')
    parts.append(f'<marker id="{name}-start" markerWidth="12" markerHeight="12" refX="2" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M11,1 L1,6 L11,11 Z" fill="{color}"/></marker>')
parts.append('</defs>')
parts.append('<g font-family="Microsoft JhengHei, Segoe UI, sans-serif">')
rect(0, 0, WIDTH, HEIGHT, '#f5f8fc', radius=0)
rect(0, 0, WIDTH, 16, TEAL, radius=0)
text(65, 100, 'NEXUS  區塊鏈平台完整架構', 61, INK, 700)
text(68, 153, '前端互動、API 示範、AI Agent、RAG、雙層記憶與 Ethereum 節點', 30, MUTED)
text(68, 198, f'原始碼快照  {date.today().isoformat()}  ·  本機設定預設值；不代表服務已啟動', 24, MUTED)
arrow([(2060, 105), (2130, 105)], TEAL)
text(2148, 114, '程式已存在的呼叫', 24, MUTED)
arrow([(2500, 105), (2570, 105)], AMBER, dashed=True)
text(2588, 114, '待前端串接／路由調整', 24, MUTED)
text(2060, 163, '箭頭表示依賴或請求方向；回應沿原通道返回', 23, MUTED)

# Three ownership boundaries.
rect(60, 235, 870, 1835, '#edf4ff', '#bfd3ee')
rect(1050, 235, 1250, 1835, '#edf8f5', '#b8dcd1')
rect(2420, 235, 720, 1835, '#f3f0fa', '#d1c6e5')
text(90, 289, '01  Nuxt 前端專案', 35, BLUE, 700)
text(1080, 289, '02  Spring Boot 外部後端', 35, TEAL, 700)
text(2450, 289, '03  資料與基礎服務', 35, PURPLE, 700)

card(90, 330, 810, 150, '瀏覽器 → Nuxt 4 / Vue 3', [
    'localhost:3000 · Vue Router · TypeScript',
    'app/app.vue → NuxtPage · ClientOnly 聊天掛載',
])
card(90, 520, 810, 260, '頁面與共用元件', [
    '/ 首頁 → /blockMain 交易工作空間',
    '/blockAdmin 管理介面 · /gatewayDemo API 示範',
    '帳戶編輯／註冊／約定帳戶／特約帳戶 Modal',
    'Three.js 場景 · 背景影片 · app/css · public/',
    '/blockAccountMain 與部分流程頁為 UI 原型',
], size=24)
card(90, 830, 810, 210, 'Pinia：wallet 狀態與登出協調', [
    '錢包地址／餘額／帳戶／公司／VIP／約定帳戶',
    'connectWallet() 為前端模擬；管理資料存在記憶體',
    'chatLogout.ts 等待所有助手保存成功後才清除狀態',
], size=24)
card(90, 1095, 810, 300, 'LlmChat.vue：兩個獨立聊天實例', [
    '主助手 +「其他業務」視窗：各自 WebSocket／歷史',
    'chat + memory.open/list/load/older/new/logout',
    '接收 delta / done / error；可重連、切換歷史主題',
    '其他業務送出 businessType="其他業務"',
    'localStorage 僅存 demo 識別碼；不存聊天全文',
    '直接連線 :8080/ws/chat，未經 Nitro 代理',
], color=TEAL, size=24)
card(90, 1455, 810, 210, '應用程式內的 ApiGateway', [
    'useApiGateway → Nuxt plugin → ApiGateway.call',
    'TransferModule (POST) · UserModule / BlockModule (GET)',
    '$fetch · retry:0 · shared/types/blockchain.ts 型別契約',
], size=23)
card(90, 1725, 810, 260, 'Nitro Server：本專案的 /api/demo', [
    'GET /users · GET /blocks · POST /transfers',
    'demoValidation.ts 驗證參數；回傳示範資料',
    '沒有資料庫、簽署或廣播鏈上交易',
    'blockMain 目前查區塊；轉帳按鈕僅開啟預覽',
    'gatewayDemo 可呼叫三種模組的示範 API',
], size=24)

card(1090, 330, 1170, 180, 'WebSocket 入口：ChatSocketConfig / ChatSocketHandler', [
    'localhost:8080/ws/chat · Origin 檢查 · chat / memory.* 訊息分流',
    '串流、逾時、中斷與儲存協調；登入背景採欄位白名單',
    '聊天室與 Agent 同屬主專案；ai_springagent 子專案未接入此流程',
], color=TEAL, size=25)
card(1090, 570, 1170, 210, 'AgentHarness：功能分類與知識問答', [
    'AgentApiCatalog + AgentAccessPolicy：判斷 API、參數與角色範圍',
    '主助手：功能路由／一般聊天；其他業務：RAG 檢索與答案組裝',
    '另提供 /api/agent/operations、/route、/dispatch',
    'API 分類只產生計畫；不自動執行轉帳、管理或其他業務 API',
], color=TEAL, size=25)
card(1090, 850, 1170, 245, 'ChatMemoryService：短期與長期記憶協調', [
    'RedisChatMemoryStore 保存近期對話／背景／待寫回狀態',
    'WebSocket attributes 僅保留伺服器產生的 Redis key',
    'MySQL 保存主題、訊息、分類、索引與 RAG 對話焦點',
    '每輪檢查點 + 約 30 秒寫回；登出／斷線儲存與清理',
    'UUID 去重；保存失敗保留狀態，前端等待 saved:true',
], color=TEAL, size=25)
card(1090, 1165, 1170, 245, 'RAG：多輪理解 → 檢索 → 附來源回答', [
    'ConversationResolver / FocusTracker → QueryRewriter',
    'OllamaRagSearch：BGE-M3 問題向量 + MySQL 文件／段落向量',
    '固定模型 digest 與前處理；READY 文件 → cosine → Top-K',
    'RagAnswerComposer 組裝答案；OllamaAgentModel 呼叫聊天模型',
    'scripts/rag.mjs：文件匯入、切段、embedding 與版本管理',
], color=TEAL, size=25)
card(1090, 1480, 1170, 190, '既有 REST API：Controller → Service → Repository / RPC', [
    '/eth/client/api · /eth/admin/api · /eth/core/api',
    '/api/eth/{clients,client-details,admins,logs}：CRUD',
    '使用者／平台／節點管理已有實作；部分交易／部署仍為模擬',
], color=TEAL, size=25)
card(1090, 1740, 550, 245, '業務資料與整合', [
    'Spring Data JPA / JdbcTemplate',
    'User / Platform / Node 服務',
    'AuthTokenService → Redis',
    'KafkaTemplate / KafkaListener',
    'OpenAPI / 日誌 / 例外處理',
], color=TEAL, size=23)
card(1710, 1740, 550, 245, 'Ethereum 存取層', [
    'EthereumNodeRegistry',
    'EthereumRpcClient → JSON-RPC',
    'Beacon REST：節點／驗證者狀態',
    'AdminContractApi：eth_call',
    'Admin.test() 唯讀合約呼叫',
], color=TEAL, size=23)

card(2450, 330, 660, 270, 'Ollama · localhost:11434', [
    'POST /api/chat：聊天／分類／答案',
    '目前預設聊天模型：',
    'hf.co/prism-ml/Bonsai-27B-gguf:Q1_0',
    'POST /api/embed：bge-m3:latest',
    '1024 維；模型可由環境變數覆寫',
], color=PURPLE, size=23)
card(2450, 850, 660, 245, 'Redis · localhost:6379', [
    '聊天短期狀態與待寫回內容',
    'ChatMemoryStore / Redis CAS 更新',
    'AuthTokenService token 儲存',
    '前端目前仍使用模擬錢包登入',
    'Redis 並非長期聊天資料庫',
], color=PURPLE, size=24)
card(2450, 1165, 660, 325, 'MySQL 8.4 · eth20', [
    'user_accounts / platform_accounts',
    'blockchain_nodes / eth_client*',
    'eth_admin / eth_log',
    'chat_memory_conversation',
    'chat_memory_message',
    'rag_knowledge_base → rag_document',
    '→ rag_chunk → rag_embedding (JSON)',
], color=PURPLE, size=23)
card(2450, 1555, 660, 255, 'Ethereum PoS 節點與合約', [
    'node-1：RPC :8545 / Beacon :3500',
    'node-2：RPC :8546 / Beacon :3501',
    '預設 chain ID：32382',
    '節點資訊／同步／驗證者／唯讀合約',
    '實際連線依環境與節點啟動狀態',
], color=PURPLE, size=24)
card(2450, 1870, 660, 155, 'Kafka · localhost:9092', [
    'test-topic：發送／監聽示範訊息',
    'local profile 預設停用 listener',
], color=PURPLE, size=24)

# Main paths and intentional integration gap.
arrow([(495, 480), (495, 520)])
arrow([(495, 780), (495, 830)])
arrow([(90, 690), (75, 690), (75, 1555), (90, 1555)])
arrow([(495, 1040), (495, 1095)], TEAL)
label(525, 1077, '連線後掛載', TEAL, 21)
arrow([(495, 1665), (495, 1725)])
label(520, 1705, '預設 /api/demo', BLUE, 22)
arrow([(900, 1215), (988, 1215), (988, 420), (1090, 420)], TEAL, both=True)
label(949, 790, 'WS', TEAL, 23)
arrow([(900, 1555), (1090, 1555)], AMBER, dashed=True)
label(940, 1535, '待串接', AMBER, 21)
arrow([(1680, 510), (1680, 570)], TEAL)
label(1702, 550, '功能分流', TEAL, 21)
arrow([(1090, 460), (1071, 460), (1071, 970), (1090, 970)], TEAL)
arrow([(2260, 710), (2280, 710), (2280, 1135), (2080, 1135), (2080, 1165)], TEAL)
label(1990, 1124, '其他業務', TEAL, 21)
arrow([(2260, 650), (2355, 650), (2355, 455), (2450, 455)], PURPLE)
label(2310, 430, 'LLM', PURPLE, 21)
arrow([(2260, 970), (2450, 970)], PURPLE, both=True)
label(2305, 947, '狀態', PURPLE, 21)
arrow([(2260, 1230), (2450, 1230)], PURPLE, both=True)
label(2310, 1207, 'SQL', PURPLE, 21)
arrow([(2260, 1350), (2390, 1350), (2390, 560), (2450, 560)], PURPLE)
label(2310, 1101, 'embed', PURPLE, 20)
arrow([(1680, 1095), (1680, 1125), (2325, 1125), (2325, 1425), (2450, 1425)], PURPLE)
label(2337, 1400, '寫回', PURPLE, 21)
arrow([(1680, 1670), (1680, 1705), (1365, 1705), (1365, 1740)], TEAL)
arrow([(1680, 1705), (1985, 1705), (1985, 1740)], TEAL)
arrow([(1640, 1820), (1675, 1820), (1675, 1690), (2320, 1690), (2320, 1465), (2450, 1465)], PURPLE)
label(2330, 1520, 'JPA', PURPLE, 21)
arrow([(2260, 1810), (2370, 1810), (2370, 1680), (2450, 1680)], PURPLE)
label(2308, 1655, 'RPC', PURPLE, 21)
arrow([(1640, 1955), (1675, 1955), (1675, 2038), (2370, 2038), (2370, 1950), (2450, 1950)], PURPLE)

# Reading notes preserve the distinction between code and a deployed system.
rect(60, 2120, 3080, 330, '#ffffff', '#d5deea')
text(90, 2175, '架構範圍與目前串接狀態', 33, INK, 700)
lines(90, 2225, [
    '① 本專案是 Nuxt 前端 + Nitro 示範 API；Spring Boot 來源位於相鄰的 sprinboot_Eth2.0_BlockChain 專案，以上以目前原始碼為準。',
    '② API_BASE 預設為 /api/demo。Spring Boot 的路徑、參數與回傳契約不同，需實作轉接；僅修改 baseURL 並不足以完成串接。',
    '③ 前端錢包連線與餘額為模擬，blockMain 的轉帳流程目前只預覽；Agent 只分類 API 或執行唯讀 RAG，不會代為廣播交易。',
    '④ 部分 docs/chat-*、docs/rag-design.md 為舊版說明；外部後端目前已有 Redis 記憶、BGE-M3 檢索與可配置的 Bonsai 聊天模型。',
    '⑤ 圖中為程式依賴與本機預設設定，未驗證本次服務啟動、資料庫內容或正式部署；HTTPS 環境的聊天連線需使用 wss://。',
], size=25, step=42)
text(65, 2500, 'NEXUS  /  SYSTEM ARCHITECTURE', 23, MUTED, 700)
text(2290, 2500, '可編輯向量圖：architecture.svg   ·   PNG：3200 × 2540', 22, MUTED)
parts.append('</g></svg>')
svg = '\n'.join(parts)
svg_path = ROOT / 'architecture.svg'
svg_path.write_text(svg, encoding='utf-8')

png_path = ROOT / 'architecture.png'
cache = ROOT / '.cache' / 'architecture-export'
cache.mkdir(parents=True, exist_ok=True)
compiler = Path(os.environ.get('WINDIR', 'C:/Windows')) / 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
renderer = cache / 'render-architecture.exe'
compiled = subprocess.run([str(compiler), '/nologo', '/r:System.Drawing.dll',
                           '/r:System.Xml.dll', f'/out:{renderer}',
                           str(ROOT / 'scripts' / 'render-architecture.cs')],
                          capture_output=True, timeout=60)
if compiled.returncode != 0:
    raise SystemExit(f'Renderer compilation failed: {compiled.stdout.decode(errors="replace")}')
command = [str(renderer), str(svg_path), str(png_path)]
result = subprocess.run(command, capture_output=True, timeout=60)
if result.returncode != 0 or not png_path.is_file():
    raise SystemExit(f'PNG rendering failed: {result.stderr.decode("utf-8", errors="replace")[-1200:]}')
header = png_path.read_bytes()[:24]
if header[:8] != b'\x89PNG\r\n\x1a\n':
    raise SystemExit('Unexpected PNG file signature')
dimensions = struct.unpack('>II', header[16:24])
if dimensions != (WIDTH, HEIGHT):
    raise SystemExit(f'Unexpected PNG dimensions: {dimensions}')
print(f'Saved {png_path.name}: {dimensions[0]} x {dimensions[1]}, {png_path.stat().st_size:,} bytes')
print(f'Saved {svg_path.name}: {svg_path.stat().st_size:,} bytes')
