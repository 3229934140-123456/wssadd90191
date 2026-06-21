import { Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { DashboardOutlined, FileTextOutlined, CheckSquareOutlined, ScheduleOutlined } from '@ant-design/icons'
import Dashboard from './pages/Dashboard'
import ReviewList from './pages/ReviewList'
import ReviewDetail from './pages/ReviewDetail'
import ActionList from './pages/ActionList'

const navItems = [
  { key: 'dashboard', label: '工作台', icon: DashboardOutlined, path: '/' },
  { key: 'reviews', label: '复盘档案', icon: FileTextOutlined, path: '/reviews' },
  { key: 'actions', label: '改进事项', icon: CheckSquareOutlined, path: '/actions' }
]

function App() {
  const navigate = useNavigate()
  const location = useLocation()
  const [activeKey, setActiveKey] = useState('dashboard')

  useEffect(() => {
    if (location.pathname.startsWith('/reviews')) {
      setActiveKey('reviews')
    } else if (location.pathname.startsWith('/actions')) {
      setActiveKey('actions')
    } else {
      setActiveKey('dashboard')
    }
  }, [location.pathname])

  const isDetailPage = location.pathname.startsWith('/reviews/') && location.pathname.length > 9

  return (
    <div className="app-main">
      {!isDetailPage && (
        <aside className="sidebar">
          <div className="sidebar-logo">
            <h1>监管处罚复盘知识库</h1>
            <p>企业法务部 · 案后复盘系统</p>
          </div>
          <nav className="sidebar-nav">
            {navItems.map(item => {
              const Icon = item.icon
              return (
                <div
                  key={item.key}
                  className={`nav-item ${activeKey === item.key ? 'active' : ''}`}
                  onClick={() => navigate(item.path)}
                >
                  <Icon />
                  <span>{item.label}</span>
                </div>
              )
            })}
          </nav>
        </aside>
      )}
      <main className="app-content" style={{ padding: isDetailPage ? 0 : 24 }}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/reviews" element={<ReviewList />} />
          <Route path="/reviews/:id" element={<ReviewDetail />} />
          <Route path="/actions" element={<ActionList />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
