export function openReport(router, id) {
  router.push({ pathname: '/bildirim/[id]', params: { id } });
}

export function backOrList(router) {
  if (router.canGoBack()) router.back();
  else router.replace('/bildirimler');
}
