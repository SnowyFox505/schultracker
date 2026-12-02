import SubPage from '../components/SubPage'
import DesignPicker from '../components/DesignPicker'
import { useAuth } from '../context/AuthContext'
import { DESIGNS, applyDesign } from '../lib/design'

export default function SettingsDesign() {
  const { profile, updateUserProfile } = useAuth()
  const current = DESIGNS.some((d) => d.id === profile?.design) ? profile.design : 'glut'

  function choose(id) {
    applyDesign(id)
    // not awaited: Firestore only answers once the server has the write, which never happens offline
    updateUserProfile({ design: id }).catch(() => {})
  }

  return (
    <SubPage title="Design">
      <DesignPicker current={current} onChoose={choose} name={(profile?.name || '').trim().split(' ')[0]} />
    </SubPage>
  )
}
