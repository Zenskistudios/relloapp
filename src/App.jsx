import { useEffect, useRef } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router'
import './App.css'
import './board.css'
import './landing.css'
import './legal.css'
import RequireAuth from './components/RequireAuth.jsx'
import AuthCallback from './pages/AuthCallback.jsx'
import Contact from './pages/Contact.jsx'
import Create from './pages/Create.jsx'
import Feed from './pages/Feed.jsx'
import Landing from './pages/Landing.jsx'
import MyProfile from './pages/MyProfile.jsx'
import Post from './pages/Post.jsx'
import Privacy from './pages/Privacy.jsx'
import Profile from './pages/Profile.jsx'
import SignIn from './pages/SignIn.jsx'
import Terms from './pages/Terms.jsx'

export default function App() {
  const { pathname } = useLocation()

  const navigationType = useNavigationType()

  const shownPath = useRef(null)

  useEffect(() => {
    // Only a change of page scrolls. Jumping to a section of the same page must not.
    if (shownPath.current === pathname) return
    shownPath.current = pathname
    // Going back to a list of posts keeps its place; PostList handles that.
    const isList = pathname === '/home' || pathname.startsWith('/profile/')
    if (navigationType === 'POP' && isList) return
    window.scrollTo(0, 0)
  }, [pathname, navigationType])

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<SignIn />} />
      <Route path="/signup" element={<SignIn />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/home" element={<Feed />} />
      <Route path="/post/:id" element={<Post />} />
      <Route path="/profile/:handle" element={<Profile />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/contact" element={<Contact />} />
      <Route element={<RequireAuth />}>
        <Route path="/create" element={<Create />} />
        <Route path="/profile" element={<MyProfile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
