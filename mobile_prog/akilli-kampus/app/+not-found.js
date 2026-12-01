import { useRouter } from 'expo-router';
import { Button, Page, StateCard } from '../src/ui/components';

export default function NotFound() {
  const router = useRouter();
  return <Page>
    <StateCard title="Sayfa bulunamadı" icon="search-off"
      action={<Button title="Ana sayfaya dön" onPress={() => router.replace('/')} />} />
  </Page>;
}
