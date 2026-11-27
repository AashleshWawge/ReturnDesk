const db = require('../db');
const AppError = require('../utils/AppError');
const {
  STATUSES,
  REASONS,
  RESOLUTIONS,
  ALLOWED_TRANSITIONS,
  LOCKED_STATUSES,
  CLOSED_STATUSES,
  REMOVABLE_STATUSES,
  SORTABLE_COLUMNS,
} = require('../constants/returnRequests');

function parsePositiveIntId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'INVALID_ID', 'Request ID must be a positive integer.');
  }
  return id;
}

function requireNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new AppError(422, 'VALIDATION_ERROR', `${fieldName} is required and must be a non-empty string.`, {
      field: fieldName,
    });
  }
  return value.trim();
}

function validateReason(reason) {
  if (!REASONS.includes(reason)) {
    throw new AppError(422, 'VALIDATION_ERROR', `Invalid reason. Must be one of: ${REASONS.join(', ')}.`, {
      field: 'reason',
      allowed: REASONS,
    });
  }
  return reason;
}

function validateQuantity(quantity) {
  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new AppError(422, 'VALIDATION_ERROR', 'quantity must be a positive integer.', {
      field: 'quantity',
    });
  }
  return qty;
}

const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;

function validateGmail(value) {
  const email = requireNonEmptyString(value, 'customer_contact');
  if (!GMAIL_REGEX.test(email)) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Customer contact must be a valid @gmail.com address.', {
      field: 'customer_contact',
    });
  }
  return email.toLowerCase();
}

async function findActiveRequestOrThrow(id, queryBuilder = db) {
  const row = await queryBuilder('return_requests')
    .where({ id })
    .whereNull('deleted_at')
    .first();

  if (!row) {
    throw new AppError(404, 'REQUEST_NOT_FOUND', `Return request #${id} was not found.`);
  }
  return row;
}

async function ensureNoLiveDuplicate(orderNumber, itemName, excludeId = null, queryBuilder = db) {
  const query = queryBuilder('return_requests')
    .whereNull('deleted_at')
    .whereNotIn('status', CLOSED_STATUSES)
    .whereRaw('LOWER(TRIM(order_number)) = LOWER(TRIM(?))', [orderNumber])
    .whereRaw('LOWER(TRIM(item_name)) = LOWER(TRIM(?))', [itemName]);

  if (excludeId !== null) {
    query.whereNot('id', excludeId);
  }

  const existing = await query.first();
  if (existing) {
    throw new AppError(
      409,
      'DUPLICATE_LIVE_REQUEST',
      `A live return request (${existing.reference}) already exists for this order and item.`,
      { existingReference: existing.reference, existingStatus: existing.status }
    );
  }
}

function validateApprovalResolution(resolution, refundAmount) {
  if (!RESOLUTIONS.includes(resolution)) {
    throw new AppError(
      422,
      'INVALID_RESOLUTION',
      `Approval requires a resolution of: ${RESOLUTIONS.join(', ')}.`,
      { allowed: RESOLUTIONS }
    );
  }

  const hasRefundAmount = refundAmount !== undefined && refundAmount !== null && refundAmount !== '';

  if (resolution === 'Refund') {
    const parsedAmount = Number(refundAmount);
    if (!hasRefundAmount || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      throw new AppError(
        422,
        'INVALID_RESOLUTION',
        'A refund amount greater than zero is required when resolution is Refund.',
        { field: 'refund_amount' }
      );
    }
    return { resolution, refundAmount: Number(parsedAmount.toFixed(2)) };
  }

  if (hasRefundAmount) {
    throw new AppError(
      422,
      'INVALID_RESOLUTION',
      'Refund amount must not be recorded when resolution is not Refund.',
      { field: 'refund_amount', resolution }
    );
  }

  return { resolution, refundAmount: null };
}

async function listRequests(query = {}) {
  const {
    q = '',
    status = '',
    reason = '',
    sortBy = 'created_at',
    sortOrder = 'desc',
    page = '1',
    pageSize = '10',
  } = query;

  if (status && !STATUSES.includes(status)) {
    throw new AppError(400, 'INVALID_QUERY_PARAM', `Invalid status filter: ${status}`, { allowed: STATUSES });
  }
  if (reason && !REASONS.includes(reason)) {
    throw new AppError(400, 'INVALID_QUERY_PARAM', `Invalid reason filter: ${reason}`, { allowed: REASONS });
  }

  const sortColumn = SORTABLE_COLUMNS[sortBy];
  if (!sortColumn) {
    throw new AppError(400, 'INVALID_QUERY_PARAM', `Invalid sortBy: ${sortBy}`, {
      allowed: Object.keys(SORTABLE_COLUMNS),
    });
  }

  const normalizedOrder = String(sortOrder).toLowerCase();
  if (normalizedOrder !== 'asc' && normalizedOrder !== 'desc') {
    throw new AppError(400, 'INVALID_QUERY_PARAM', 'sortOrder must be asc or desc.');
  }

  const pageNum = Number(page);
  const limitNum = Number(pageSize);
  if (!Number.isInteger(pageNum) || pageNum < 1) {
    throw new AppError(400, 'INVALID_QUERY_PARAM', 'page must be an integer >= 1.');
  }
  if (!Number.isInteger(limitNum) || limitNum < 1 || limitNum > 100) {
    throw new AppError(400, 'INVALID_QUERY_PARAM', 'pageSize must be an integer between 1 and 100.');
  }

  const baseQuery = db('return_requests').whereNull('deleted_at');

  if (status) {
    baseQuery.where('status', status);
  }
  if (reason) {
    baseQuery.where('reason', reason);
  }

  const searchTerm = typeof q === 'string' ? q.trim() : '';
  if (searchTerm) {
    baseQuery.where((qb) => {
      qb.whereILike('customer_name', `%${searchTerm}%`)
        .orWhereILike('order_number', `%${searchTerm}%`)
        .orWhereILike('reference', `%${searchTerm}%`);
    });
  }

  const countResult = await baseQuery.clone().count('* as total').first();
  const total = Number(countResult.total);
  const totalPages = Math.max(1, Math.ceil(total / limitNum));
  const offset = (pageNum - 1) * limitNum;

  const rows = await baseQuery
    .clone()
    .select('*')
    .orderBy(sortColumn, normalizedOrder)
    .orderBy('id', 'desc')
    .limit(limitNum)
    .offset(offset);

  return {
    data: rows,
    meta: {
      page: pageNum,
      pageSize: limitNum,
      total,
      totalPages,
    },
  };
}

async function createRequest(payload = {}) {
  const customer_name = requireNonEmptyString(payload.customer_name, 'customer_name');
  const customer_contact = validateGmail(payload.customer_contact);
  const order_number = requireNonEmptyString(payload.order_number, 'order_number');
  const item_name = requireNonEmptyString(payload.item_name, 'item_name');
  const quantity = validateQuantity(payload.quantity);
  const reason = validateReason(payload.reason);

  return db.transaction(async (trx) => {
    await ensureNoLiveDuplicate(order_number, item_name, null, trx);

    const [inserted] = await trx('return_requests')
      .insert({
        customer_name,
        customer_contact,
        order_number,
        item_name,
        quantity,
        reason,
        status: 'Open',
      })
      .returning('*');

    const reference = `RD-${1000 + inserted.id}`;
    const [updated] = await trx('return_requests')
      .where({ id: inserted.id })
      .update({ reference })
      .returning('*');

    return updated;
  });
}

async function getRequestById(rawId) {
  const id = parsePositiveIntId(rawId);
  const request = await findActiveRequestOrThrow(id);

  const notes = await db('request_notes')
    .where({ request_id: id })
    .orderBy('created_at', 'asc')
    .orderBy('id', 'asc');

  return { ...request, notes };
}

async function updateRequest(rawId, payload = {}) {
  const id = parsePositiveIntId(rawId);

  return db.transaction(async (trx) => {
    const existing = await findActiveRequestOrThrow(id, trx);

    // Rule 4: Locked once decided
    if (LOCKED_STATUSES.includes(existing.status)) {
      throw new AppError(
        409,
        'REQUEST_LOCKED',
        `Cannot edit request details once status is ${existing.status}.`,
        { status: existing.status }
      );
    }

    const updates = {};
    if (payload.customer_name !== undefined) {
      updates.customer_name = requireNonEmptyString(payload.customer_name, 'customer_name');
    }
    if (payload.customer_contact !== undefined) {
      updates.customer_contact = validateGmail(payload.customer_contact);
    }
    if (payload.order_number !== undefined) {
      updates.order_number = requireNonEmptyString(payload.order_number, 'order_number');
    }
    if (payload.item_name !== undefined) {
      updates.item_name = requireNonEmptyString(payload.item_name, 'item_name');
    }
    if (payload.quantity !== undefined) {
      updates.quantity = validateQuantity(payload.quantity);
    }
    if (payload.reason !== undefined) {
      updates.reason = validateReason(payload.reason);
    }

    if (Object.keys(updates).length === 0) {
      throw new AppError(400, 'VALIDATION_ERROR', 'No editable fields provided.');
    }

    const nextOrder = updates.order_number ?? existing.order_number;
    const nextItem = updates.item_name ?? existing.item_name;
    await ensureNoLiveDuplicate(nextOrder, nextItem, id, trx);

    updates.updated_at = trx.fn.now();

    const [updated] = await trx('return_requests')
      .where({ id })
      .update(updates)
      .returning('*');

    return updated;
  });
}

async function transitionRequest(rawId, payload = {}) {
  const id = parsePositiveIntId(rawId);
  const targetStatus = payload.targetStatus;

  if (!STATUSES.includes(targetStatus)) {
    throw new AppError(422, 'VALIDATION_ERROR', `Invalid targetStatus. Must be one of: ${STATUSES.join(', ')}.`, {
      field: 'targetStatus',
      allowed: STATUSES,
    });
  }

  return db.transaction(async (trx) => {
    const existing = await findActiveRequestOrThrow(id, trx);
    const allowedNext = ALLOWED_TRANSITIONS[existing.status] || [];

    // Rule 1: Fixed lifecycle transitions
    if (!allowedNext.includes(targetStatus)) {
      throw new AppError(
        409,
        'INVALID_STATE_TRANSITION',
        `Cannot transition request from ${existing.status} to ${targetStatus}.`,
        {
          currentStatus: existing.status,
          targetStatus,
          allowedTransitions: allowedNext,
        }
      );
    }

    const updates = {
      status: targetStatus,
      updated_at: trx.fn.now(),
    };

    // Rule 2: Approval needs a valid resolution (and refund amount rules)
    if (targetStatus === 'Approved') {
      const { resolution, refundAmount } = validateApprovalResolution(
        payload.resolution,
        payload.refund_amount
      );
      updates.resolution = resolution;
      updates.refund_amount = refundAmount;
    }

    const [updated] = await trx('return_requests')
      .where({ id })
      .update(updates)
      .returning('*');

    return updated;
  });
}

async function removeRequest(rawId) {
  const id = parsePositiveIntId(rawId);

  return db.transaction(async (trx) => {
    const existing = await findActiveRequestOrThrow(id, trx);

    // Rule 5: Only Open or Rejected requests may be removed
    if (!REMOVABLE_STATUSES.includes(existing.status)) {
      throw new AppError(
        409,
        'REMOVAL_NOT_ALLOWED',
        `Requests in ${existing.status} status cannot be removed. Only Open or Rejected requests may be removed.`,
        { currentStatus: existing.status, removableStatuses: REMOVABLE_STATUSES }
      );
    }

    await trx('return_requests')
      .where({ id })
      .update({
        deleted_at: trx.fn.now(),
        updated_at: trx.fn.now(),
      });

    return { id, reference: existing.reference, removed: true };
  });
}

async function addNote(rawId, payload = {}) {
  const id = parsePositiveIntId(rawId);
  const body = requireNonEmptyString(payload.body, 'body');
  const author =
    typeof payload.author === 'string' && payload.author.trim().length > 0
      ? payload.author.trim()
      : 'Support Agent';

  await findActiveRequestOrThrow(id);

  const [note] = await db('request_notes')
    .insert({
      request_id: id,
      author,
      body,
    })
    .returning('*');

  return note;
}

module.exports = {
  listRequests,
  createRequest,
  getRequestById,
  updateRequest,
  transitionRequest,
  removeRequest,
  addNote,
};
