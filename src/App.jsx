import './App.css'
import Pages from "@/pages/index.jsx"
import { Toaster } from "@/components/ui/toaster"

function App() {
  return (
    <>
      <div style={{ background: 'black', color: 'white', padding: '8px', textAlign: 'center', fontWeight: 'bold' }}>
        MAGR Mosque App – DEBUG BANNER
      </div>
      <Pages />
      <Toaster />
    </>
  )
}

export default App
