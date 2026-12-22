const app = require('./app');

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.listen(PORT, HOST, () => {
  console.log('====================================================');
  console.log('  CSC418 DevOps Final: Assignment Submission Portal');
  console.log(`  Server listening on http://${HOST}:${PORT}`);
  console.log(`  Data directory: ${app.__dataDir}`);
  console.log(`  Health Check: http://localhost:${PORT}/api/health`);
  console.log(`  Submissions API: http://localhost:${PORT}/api/submissions`);
  console.log('====================================================');
});
