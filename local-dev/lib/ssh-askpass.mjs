// Lo ejecuta ssh vía SSH_ASKPASS. El orquestador pone el secreto solo en el
// entorno de ese ssh. Aquí no hay argumentos, ni disco, ni logs.
const secret = process.env.LOCAL_DEV_SSH_ASKPASS_SECRET ?? '';
if (secret !== '') process.stdout.write(`${secret}\n`);
