// Container entry point.
// Normal start: just run the API.
// One-time demo data: set SEED_ON_START=true, deploy once, then remove the variable.
// WARNING: the seed script wipes the whole database, so never leave SEED_ON_START on.
const { spawn } = require('child_process');
const path = require('path');

function startServer() {
  require('../src/server');
}

if (process.env.SEED_ON_START !== 'true') {
  startServer();
} else {
  console.log('SEED_ON_START=true -> running the seed script once before starting the API');
  const child = spawn(process.execPath, [path.join(__dirname, 'seed.js')], { stdio: 'inherit' });
  // The seed script can stay open because of the optional Redis retry loop, so never wait forever.
  const timer = setTimeout(() => {
    console.log('Seed still open after 60 s, stopping it and starting the API');
    child.kill();
  }, 60000);
  child.on('exit', (code) => {
    clearTimeout(timer);
    console.log(`Seed finished (exit code ${code}). Starting the API.`);
    startServer();
  });
}
