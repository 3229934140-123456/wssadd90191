import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

process.env.APP_ROOT = path.join(__dirname, '../..')
export const VITE_DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')
process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL
  ? path.join(process.env.APP_ROOT, 'public')
  : RENDERER_DIST

let win: BrowserWindow | null

interface DBData {
  reviews: any[]
  timeline_events: any[]
  attachments: any[]
  responsibility_links: any[]
  action_items: any[]
}

let dbPath = ''
let filesPath = ''

function initPaths() {
  const userDataPath = app.getPath('userData')
  dbPath = path.join(userDataPath, 'data.json')
  filesPath = path.join(userDataPath, 'files')
  if (!fs.existsSync(filesPath)) {
    fs.mkdirSync(filesPath, { recursive: true })
  }
  if (!fs.existsSync(dbPath)) {
    const empty: DBData = {
      reviews: [],
      timeline_events: [],
      attachments: [],
      responsibility_links: [],
      action_items: []
    }
    fs.writeFileSync(dbPath, JSON.stringify(empty, null, 2), 'utf-8')
  }
}

function readDB(): DBData {
  try {
    const raw = fs.readFileSync(dbPath, 'utf-8')
    return JSON.parse(raw)
  } catch {
    return { reviews: [], timeline_events: [], attachments: [], responsibility_links: [], action_items: [] }
  }
}

function writeDB(data: DBData) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf-8')
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

function createWindow() {
  win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: '#f0f2f5',
    title: '监管处罚复盘知识库',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    win.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.whenReady().then(() => {
  initPaths()
  createWindow()
})

ipcMain.handle('review:list', (_event, filters) => {
  const db = readDB()
  let list = [...db.reviews]
  if (filters?.keyword) {
    const kw = (filters.keyword as string).toLowerCase()
    list = list.filter(r =>
      r.case_name.toLowerCase().includes(kw) ||
      r.case_number.toLowerCase().includes(kw)
    )
  }
  if (filters?.status) {
    list = list.filter(r => r.status === filters.status)
  }
  list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  return list
})

ipcMain.handle('review:get', (_event, id: string) => {
  const db = readDB()
  const review = db.reviews.find(r => r.id === id)
  if (!review) return null
  const timeline = db.timeline_events
    .filter(t => t.review_id === id)
    .sort((a, b) => {
      const d = new Date(a.event_date).getTime() - new Date(b.event_date).getTime()
      return d !== 0 ? d : a.sort_order - b.sort_order
    })
  const attachments = db.attachments
    .filter(a => a.review_id === id)
    .sort((a, b) => new Date(b.uploaded_at).getTime() - new Date(a.uploaded_at).getTime())
  const responsibilities = db.responsibility_links
    .filter(r => r.review_id === id)
    .sort((a, b) => a.sort_order - b.sort_order)
  const actions = db.action_items
    .filter(a => a.review_id === id)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  return { review, timeline, attachments, responsibilities, actions }
})

ipcMain.handle('review:create', (_event, data) => {
  const db = readDB()
  const now = new Date().toISOString()
  const id = generateId()
  const review = {
    id,
    case_number: data.case_number || '',
    case_name: data.case_name || '',
    regulatory_authority: data.regulatory_authority || '',
    penalty_type: data.penalty_type || '',
    trigger_reason: data.trigger_reason || '',
    regulatory_focus: data.regulatory_focus || '',
    defense_space: data.defense_space || '',
    final_loss: data.final_loss || '',
    avoidable_points: data.avoidable_points || '',
    summary: data.summary || '',
    status: data.status || 'draft',
    created_at: now,
    updated_at: now,
    closed_at: data.closed_at || null
  }
  db.reviews.push(review)
  writeDB(db)
  return id
})

ipcMain.handle('review:update', (_event, id: string, data) => {
  const db = readDB()
  const idx = db.reviews.findIndex(r => r.id === id)
  if (idx < 0) return false
  const now = new Date().toISOString()
  db.reviews[idx] = {
    ...db.reviews[idx],
    ...data,
    updated_at: now,
    closed_at: data.closed_at ?? db.reviews[idx].closed_at
  }
  writeDB(db)
  return true
})

ipcMain.handle('review:delete', (_event, id: string) => {
  const db = readDB()
  db.reviews = db.reviews.filter(r => r.id !== id)
  db.timeline_events = db.timeline_events.filter(t => t.review_id !== id)
  db.attachments = db.attachments.filter(a => a.review_id !== id)
  db.responsibility_links = db.responsibility_links.filter(r => r.review_id !== id)
  db.action_items = db.action_items.map(a => a.review_id === id ? { ...a, review_id: null } : a)
  writeDB(db)
  return true
})

ipcMain.handle('timeline:create', (_event, reviewId: string, data) => {
  const db = readDB()
  const id = generateId()
  const now = new Date().toISOString()
  db.timeline_events.push({
    id,
    review_id: reviewId,
    event_type: data.event_type,
    event_date: data.event_date,
    title: data.title,
    description: data.description || '',
    sort_order: data.sort_order || 0,
    created_at: now
  })
  writeDB(db)
  return id
})

ipcMain.handle('timeline:update', (_event, id: string, data) => {
  const db = readDB()
  const idx = db.timeline_events.findIndex(t => t.id === id)
  if (idx < 0) return false
  db.timeline_events[idx] = { ...db.timeline_events[idx], ...data }
  writeDB(db)
  return true
})

ipcMain.handle('timeline:delete', (_event, id: string) => {
  const db = readDB()
  db.timeline_events = db.timeline_events.filter(t => t.id !== id)
  writeDB(db)
  return true
})

ipcMain.handle('responsibility:create', (_event, reviewId: string, data) => {
  const db = readDB()
  const id = generateId()
  const now = new Date().toISOString()
  db.responsibility_links.push({
    id,
    review_id: reviewId,
    department: data.department,
    role: data.role || '',
    person: data.person || '',
    responsibility: data.responsibility || '',
    level: data.level || 'medium',
    sort_order: data.sort_order || 0,
    created_at: now
  })
  writeDB(db)
  return id
})

ipcMain.handle('responsibility:update', (_event, id: string, data) => {
  const db = readDB()
  const idx = db.responsibility_links.findIndex(r => r.id === id)
  if (idx < 0) return false
  db.responsibility_links[idx] = { ...db.responsibility_links[idx], ...data }
  writeDB(db)
  return true
})

ipcMain.handle('responsibility:delete', (_event, id: string) => {
  const db = readDB()
  db.responsibility_links = db.responsibility_links.filter(r => r.id !== id)
  writeDB(db)
  return true
})

ipcMain.handle('action:list', (_event, filters) => {
  const db = readDB()
  let list = db.action_items.map(a => {
    const review = db.reviews.find(r => r.id === a.review_id)
    return { ...a, review_name: review?.case_name || '' }
  })
  const statusOrder: Record<string, number> = { pending: 1, in_progress: 2, completed: 3, cancelled: 4 }
  if (filters?.status) {
    list = list.filter(a => a.status === filters.status)
  }
  if (filters?.department) {
    list = list.filter(a => a.assignee_department === filters.department)
  }
  list.sort((a, b) => {
    const s = (statusOrder[a.status] || 9) - (statusOrder[b.status] || 9)
    return s !== 0 ? s : new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  })
  return list
})

ipcMain.handle('action:create', (_event, data) => {
  const db = readDB()
  const id = generateId()
  const now = new Date().toISOString()
  db.action_items.push({
    id,
    review_id: data.review_id || null,
    title: data.title,
    description: data.description || '',
    assignee_department: data.assignee_department || '',
    assignee_person: data.assignee_person || '',
    priority: data.priority || 'medium',
    status: data.status || 'pending',
    due_date: data.due_date || null,
    completed_at: null,
    created_at: now,
    updated_at: now
  })
  writeDB(db)
  return id
})

ipcMain.handle('action:update', (_event, id: string, data) => {
  const db = readDB()
  const idx = db.action_items.findIndex(a => a.id === id)
  if (idx < 0) return false
  const now = new Date().toISOString()
  db.action_items[idx] = {
    ...db.action_items[idx],
    ...data,
    updated_at: now,
    completed_at: data.status === 'completed' ? (data.completed_at || new Date().toISOString()) : null
  }
  writeDB(db)
  return true
})

ipcMain.handle('action:delete', (_event, id: string) => {
  const db = readDB()
  db.action_items = db.action_items.filter(a => a.id !== id)
  writeDB(db)
  return true
})

ipcMain.handle('attachment:upload', async (_event, reviewId: string, sourcePath: string, fileName: string, category: string) => {
  const ext = path.extname(fileName)
  const storedName = generateId() + ext
  const destPath = path.join(filesPath, storedName)
  fs.copyFileSync(sourcePath, destPath)
  const stats = fs.statSync(destPath)
  const id = generateId()
  const now = new Date().toISOString()
  const db = readDB()
  const att = {
    id,
    review_id: reviewId,
    file_name: fileName,
    file_path: destPath,
    file_type: ext,
    file_size: stats.size,
    category: category || '',
    uploaded_at: now
  }
  db.attachments.push(att)
  writeDB(db)
  return att
})

ipcMain.handle('attachment:delete', (_event, id: string) => {
  const db = readDB()
  const att = db.attachments.find(a => a.id === id)
  if (att && fs.existsSync(att.file_path)) {
    try { fs.unlinkSync(att.file_path) } catch {}
  }
  db.attachments = db.attachments.filter(a => a.id !== id)
  writeDB(db)
  return true
})

ipcMain.handle('attachment:open', (_event, filePath: string) => {
  shell.openPath(filePath)
  return true
})

ipcMain.handle('dialog:openFile', async () => {
  if (!win) return null
  const result = await dialog.showOpenDialog(win, {
    properties: ['openFile'],
    filters: [
      { name: '所有文件', extensions: ['*'] },
      { name: 'PDF', extensions: ['pdf'] },
      { name: 'Word', extensions: ['doc', 'docx'] },
      { name: 'Excel', extensions: ['xls', 'xlsx'] },
      { name: '图片', extensions: ['jpg', 'jpeg', 'png', 'gif'] }
    ]
  })
  return result.canceled ? null : result.filePaths[0]
})

ipcMain.handle('stats:overview', () => {
  const db = readDB()
  const totalReviews = db.reviews.length
  const draftReviews = db.reviews.filter(r => r.status === 'draft' || r.status === 'reviewing').length
  const closedReviews = db.reviews.filter(r => r.status === 'closed').length
  const pendingActions = db.action_items.filter(a => a.status === 'pending' || a.status === 'in_progress').length
  const completedActions = db.action_items.filter(a => a.status === 'completed').length
  return { totalReviews, draftReviews, closedReviews, pendingActions, completedActions }
})
