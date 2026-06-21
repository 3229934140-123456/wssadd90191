import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('api', {
  reviewList: (filters?: any) => ipcRenderer.invoke('review:list', filters),
  reviewGet: (id: string) => ipcRenderer.invoke('review:get', id),
  reviewCreate: (data: any) => ipcRenderer.invoke('review:create', data),
  reviewUpdate: (id: string, data: any) => ipcRenderer.invoke('review:update', id, data),
  reviewDelete: (id: string) => ipcRenderer.invoke('review:delete', id),

  timelineCreate: (reviewId: string, data: any) => ipcRenderer.invoke('timeline:create', reviewId, data),
  timelineUpdate: (id: string, data: any) => ipcRenderer.invoke('timeline:update', id, data),
  timelineDelete: (id: string) => ipcRenderer.invoke('timeline:delete', id),

  responsibilityCreate: (reviewId: string, data: any) => ipcRenderer.invoke('responsibility:create', reviewId, data),
  responsibilityUpdate: (id: string, data: any) => ipcRenderer.invoke('responsibility:update', id, data),
  responsibilityDelete: (id: string) => ipcRenderer.invoke('responsibility:delete', id),

  actionList: (filters?: any) => ipcRenderer.invoke('action:list', filters),
  actionCreate: (data: any) => ipcRenderer.invoke('action:create', data),
  actionUpdate: (id: string, data: any) => ipcRenderer.invoke('action:update', id, data),
  actionDelete: (id: string) => ipcRenderer.invoke('action:delete', id),

  attachmentUpload: (reviewId: string, sourcePath: string, fileName: string, category: string) =>
    ipcRenderer.invoke('attachment:upload', reviewId, sourcePath, fileName, category),
  attachmentDelete: (id: string) => ipcRenderer.invoke('attachment:delete', id),
  attachmentOpen: (filePath: string) => ipcRenderer.invoke('attachment:open', filePath),

  dialogOpenFile: () => ipcRenderer.invoke('dialog:openFile'),

  statsOverview: () => ipcRenderer.invoke('stats:overview')
})
