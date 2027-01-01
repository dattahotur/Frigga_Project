// Raw driver exceptions may include credentials. Emit only known categories to stdout.
// Monitoring leaves Node's normal fatal exit behavior intact.
process.on('uncaughtExceptionMonitor', (error) => {
  let category = 'unexpected failure'
  if (error?.code === 18 || /authentication failed|bad auth/i.test(error?.message))
    category = 'database authentication failed'
  else if (error?.code === 13 || /not authorized/i.test(error?.message))
    category = 'database permission denied'
  else if (error?.name === 'MongoParseError' || error?.name === 'URIError')
    category = 'invalid database URI'
  else if (['ENOTFOUND', 'ENODATA', 'EAI_AGAIN'].includes(error?.code))
    category = 'database DNS failure'
  else if (/ServerSelectionError/.test(error?.name))
    category = 'database server unreachable'
  console.log(process.env.SERVICE_NAME, category)
})
