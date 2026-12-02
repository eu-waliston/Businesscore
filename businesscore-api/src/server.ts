import mongoose from 'mongoose';
import { app } from './app';
(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/businesscore?replicaSet=rs0');
  app.listen(+(process.env.PORT || 3333), () => console.log('BusinessCore API ativa'));
})();
