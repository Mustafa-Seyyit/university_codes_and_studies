import { useCallback } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Loading, Page, QueryProblem, StateCard } from '../../src/ui/components';
import ReportForm from '../../src/ui/ReportForm';
import { backOrList } from '../../src/ui/routes';
import { useReportQuery } from '../../src/ui/useReportQuery';

export default function EditReport() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { data, error, loading, reload } = useReportQuery(useCallback(repository => repository.report(id), [id]));

  if (data) return <ReportForm key={data.id} original={data} />;
  return <Page>
    {error ? <QueryProblem error={error} reload={reload} /> : loading ? <Loading /> : (
      <StateCard title="Bildirim bulunamadı" icon="search-off"
        action={<Button title="Geri dön" onPress={() => backOrList(router)} />} />
    )}
  </Page>;
}
