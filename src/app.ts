import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import morgan from 'morgan';
import quizzesRouter from './routes/quizzes';
import attemptsRouter from './routes/attempts';
import usersRouter from './routes/users';
import { errorHandler } from './utils/errorHandler';

const app = express();

app.use(morgan('dev'));
app.use(cors());
app.use(bodyParser.json({ limit: '1mb' }));

app.use('/api/quizzes', quizzesRouter);
app.use('/api/attempts', attemptsRouter);
app.use('/api/users', usersRouter);

app.get('/', (_req, res) => {
  res.json({ ok: true, service: 'AI Development Quiz App API' });
});

app.use(errorHandler);

export default app;