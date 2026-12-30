const mongoose = require('mongoose');

const STATUSES = ['Applied', 'Interview Scheduled', 'Selected', 'Rejected'];
const JOB_TYPES = ['Full-time', 'Part-time', 'Internship', 'Contract'];

const applicationSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minlength: [2, 'Company name must be at least 2 characters'],
      maxlength: [100, 'Company name cannot exceed 100 characters'],
    },
    position: {
      type: String,
      required: [true, 'Job position is required'],
      trim: true,
      minlength: [2, 'Job position must be at least 2 characters'],
      maxlength: [100, 'Job position cannot exceed 100 characters'],
    },
    jobDescription: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Job description cannot exceed 2000 characters'],
    },
    applicationDate: {
      type: Date,
      required: [true, 'Application date is required'],
      validate: {
        validator: (v) => v <= new Date(Date.now() + 24 * 60 * 60 * 1000), // 1 day grace for time zones
        message: 'Application date cannot be in the future',
      },
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: `Status must be one of: ${STATUSES.join(', ')}` },
      default: 'Applied',
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [100, 'Location cannot exceed 100 characters'],
    },
    jobType: {
      type: String,
      enum: { values: JOB_TYPES, message: `Job type must be one of: ${JOB_TYPES.join(', ')}` },
      required: [true, 'Job type is required'],
    },
    interviewDate: {
      type: Date,
      default: null,
      validate: {
        // Interview cannot precede the application. `this` is the document (not available in update validators).
        validator: function (v) {
          return !v || !this.applicationDate || v >= this.applicationDate;
        },
        message: 'Interview date cannot be before the application date',
      },
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
    },
  },
  { timestamps: true }
);

// Cross-field rule: an "Interview Scheduled" application must have an interview date.
applicationSchema.pre('validate', function () {
  if (this.status === 'Interview Scheduled' && !this.interviewDate) {
    this.invalidate('interviewDate', 'Interview date is required when status is Interview Scheduled');
  }
});

// Speeds up the default list sort and status filter.
applicationSchema.index({ applicationDate: -1 });
applicationSchema.index({ status: 1 });

const Application = mongoose.model('Application', applicationSchema);

module.exports = Application;
module.exports.STATUSES = STATUSES;
module.exports.JOB_TYPES = JOB_TYPES;
