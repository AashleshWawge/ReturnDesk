const STATUSES = ['Open', 'In Review', 'Approved', 'Rejected', 'Completed'];

const REASONS = [
  'Damaged',
  'Wrong Item',
  'Size Issue',
  'Not As Described',
  'Changed Mind',
];

const RESOLUTIONS = ['Refund', 'Replacement', 'Store Credit'];

const ALLOWED_TRANSITIONS = {
  Open: ['In Review'],
  'In Review': ['Approved', 'Rejected'],
  Approved: ['Completed'],
  Rejected: [],
  Completed: [],
};

const LOCKED_STATUSES = ['Approved', 'Rejected', 'Completed'];
const CLOSED_STATUSES = ['Rejected', 'Completed'];
const REMOVABLE_STATUSES = ['Open', 'Rejected'];

const SORTABLE_COLUMNS = {
  created_at: 'created_at',
  status: 'status',
  reference: 'reference',
  customer_name: 'customer_name',
};

module.exports = {
  STATUSES,
  REASONS,
  RESOLUTIONS,
  ALLOWED_TRANSITIONS,
  LOCKED_STATUSES,
  CLOSED_STATUSES,
  REMOVABLE_STATUSES,
  SORTABLE_COLUMNS,
};
