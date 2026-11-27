const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env.local') });
dotenv.config({ path: path.resolve(__dirname, '.env') });

const app = require('./app');

const PORT = Number(process.env.PORT) || 5000;

app.listen(PORT, () => {
  console.log(`ReturnDesk backend listening on port ${PORT}`);
});
