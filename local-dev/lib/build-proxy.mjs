// Arma el JSON de DEV_PROXY. Los target salen del catálogo, nunca de un .env.
// Un id en localBackendIds apunta a localTarget (remote false). El resto, a PRE.
export function buildProxy(config, options) {
  const localBackendIds = options?.localBackendIds;
  if (!(localBackendIds instanceof Set)) {
    throw new Error('buildProxy espera { localBackendIds: Set }.');
  }
  const known = new Set(config.backends.map((backend) => backend.id));
  for (const id of localBackendIds) {
    if (!known.has(id)) throw new Error(`buildProxy: backend desconocido «${id}».`);
  }
  return {
    publicOrigin: config.publicOrigin,
    backends: config.backends.map((backend) => {
      const local = localBackendIds.has(backend.id);
      return {
        prefix: backend.prefix,
        target: local ? backend.localTarget : backend.preTarget,
        remote: !local,
      };
    }),
  };
}

export function describeProxy(proxy) {
  const destinos = proxy.backends.map((backend) => {
    const donde = backend.remote ? 'PRE' : 'local';
    return `${backend.prefix} → ${backend.target} (${donde})`;
  });
  return `${proxy.publicOrigin}; ${destinos.join('; ')}`;
}
