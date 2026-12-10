import HomeScreen from '../components/home/HomeScreen'
import { useHomeData } from '../lib/useHomeData'

export default function Home() {
  const data = useHomeData()
  return <HomeScreen data={data} />
}
