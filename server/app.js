const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const applicationRoutes = require('./routes/applicationRoutes');
const requireDb = require('./middleware/requireDb');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

app.get('/api/health', (req, res) => res.status(200).json({ success: true, message: 'TrackIt API is running' }));
app.use('/api/applications', requireDb, applicationRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
