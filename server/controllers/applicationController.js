const Application = require('../models/Application');
const ApiError = require('../middleware/ApiError');

// Only these fields may be set by clients (prevents mass-assignment of _id, timestamps, etc.).
const ALLOWED_FIELDS = [
  'companyName', 'position', 'jobDescription', 'applicationDate',
  'status', 'location', 'jobType', 'interviewDate', 'notes',
];

const pickFields = (body = {}) =>
  Object.fromEntries(ALLOWED_FIELDS.filter((f) => f in body).map((f) => [f, body[f]]));

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Case-insensitive duplicate check: same company + position on the same calendar day (UTC).
async function findDuplicate({ companyName, position, applicationDate }, excludeId) {
  if (!companyName || !position || !applicationDate) return null;
  const day = new Date(applicationDate);
  if (Number.isNaN(day.getTime())) return null;
  const start = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  const query = { applicationDate: { $gte: start, $lt: end } };
  if (excludeId) query._id = { $ne: excludeId };
  return Application.findOne(query)
    .where('companyName').equals(String(companyName).trim())
    .where('position').equals(String(position).trim())
    .collation({ locale: 'en', strength: 2 });
}

// GET /api/applications?search=&status=&sort=asc|desc
exports.getApplications = async (req, res) => {
  const { search, status, sort } = req.query;
  const filter = {};

  if (status && status !== 'All') {
    if (!Application.STATUSES.includes(status)) {
      throw new ApiError(400, `Invalid status filter. Use one of: ${Application.STATUSES.join(', ')}`);
    }
    filter.status = status;
  }
  if (search && String(search).trim()) {
    const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [{ companyName: rx }, { position: rx }, { location: rx }];
  }
  if (sort && !['asc', 'desc'].includes(sort)) {
    throw new ApiError(400, 'Invalid sort value. Use "asc" or "desc"');
  }

  const direction = sort === 'asc' ? 1 : -1;
  const applications = await Application.find(filter).sort({ applicationDate: direction, createdAt: -1 });
  res.status(200).json({ success: true, count: applications.length, data: applications });
};

// GET /api/applications/stats  (dashboard totals + 5 most recent)
exports.getStats = async (req, res) => {
  const [grouped, recent] = await Promise.all([
    Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Application.find().sort({ applicationDate: -1, createdAt: -1 }).limit(5),
  ]);
  const byStatus = Object.fromEntries(Application.STATUSES.map((s) => [s, 0]));
  grouped.forEach((g) => { byStatus[g._id] = g.count; });
  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);

  const upcomingInterviews = await Application.find({
    interviewDate: { $gte: new Date() },
    status: 'Interview Scheduled',
  }).sort({ interviewDate: 1 }).limit(5);

  res.status(200).json({ success: true, data: { total, byStatus, recent, upcomingInterviews } });
};

// GET /api/applications/:id
exports.getApplication = async (req, res) => {
  const application = await Application.findById(req.params.id);
  if (!application) throw new ApiError(404, 'Application not found');
  res.status(200).json({ success: true, data: application });
};

// POST /api/applications
exports.createApplication = async (req, res) => {
  const data = pickFields(req.body);
  if (await findDuplicate(data)) {
    throw new ApiError(409, 'An application for this company and position on this date already exists');
  }
  const application = await Application.create(data);
  res.status(201).json({ success: true, data: application });
};

// PUT /api/applications/:id
exports.updateApplication = async (req, res) => {
  const application = await Application.findById(req.params.id);
  if (!application) throw new ApiError(404, 'Application not found');

  const data = pickFields(req.body);
  application.set(data); // load into the document so full schema validation (incl. cross-field rules) runs on save

  if (await findDuplicate(application.toObject(), application._id)) {
    throw new ApiError(409, 'An application for this company and position on this date already exists');
  }
  await application.save();
  res.status(200).json({ success: true, data: application });
};

// DELETE /api/applications/:id
exports.deleteApplication = async (req, res) => {
  const application = await Application.findByIdAndDelete(req.params.id);
  if (!application) throw new ApiError(404, 'Application not found');
  res.status(200).json({ success: true, message: 'Application deleted', data: { _id: application._id } });
};
